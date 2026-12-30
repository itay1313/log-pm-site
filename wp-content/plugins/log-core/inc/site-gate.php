<?php
/**
 * The site's gate until launch: the site is published, and one password opens it.
 *
 * A visitor without the password gets a single page with a field for it (401, never indexed). The right
 * password leaves a cookie in that browser for 30 days and the whole site opens the way the public will see
 * it: no account, no WordPress bar. Signed-in editors pass without it. The brand book keeps its own lock.
 * wp-admin, the login page, AJAX and cron are untouched. The REST API answers editors, visitors who unlocked,
 * and GitHub's deploy, which proves itself with its own token (deploy.php).
 *
 * Settings → General → "גישה לאתר": the password, and the switch that opens the site on launch day.
 * The switch is still stored as `log_coming_soon`, the name it had when this was a holding page, so the live
 * site stayed closed across the deploy that changed it.
 */

defined( 'ABSPATH' ) || exit;

const LOG_GATE_COOKIE = 'log_gate';
const LOG_GATE_DAYS   = 30;
const LOG_GATE_TRIES  = 8;   // wrong passwords from one address before it has to wait
const LOG_GATE_WAIT   = 600; // seconds

function log_gate_on(): bool {
	return (bool) get_option( 'log_coming_soon', '1' );
}

/**
 * The password. Nobody types the first one: it is made here, at random, the first time the gate needs it,
 * and an administrator reads or replaces it in Settings → General.
 */
function log_gate_password(): string {
	$password = trim( (string) get_option( 'log_gate_password', '' ) );
	if ( $password === '' ) {
		$password = wp_generate_password( 14, false );
		update_option( 'log_gate_password', $password, false );
	}
	return $password;
}

/** What the cookie holds: a keyed hash of the password, so replacing the password signs everyone out. */
function log_gate_token( ?string $password = null ): string {
	return hash_hmac( 'sha256', $password ?? log_gate_password(), wp_salt( 'auth' ) );
}

function log_gate_unlocked(): bool {
	$cookie = (string) ( $_COOKIE[ LOG_GATE_COOKIE ] ?? '' );
	return $cookie !== '' && hash_equals( log_gate_token(), $cookie );
}

add_action( 'admin_init', function () {
	register_setting( 'general', 'log_coming_soon', [
		'type'              => 'string',
		'default'           => '1',
		'sanitize_callback' => fn( $v ) => $v ? '1' : '0',
	] );
	register_setting( 'general', 'log_gate_password', [
		'type'              => 'string',
		'default'           => '',
		'sanitize_callback' => function ( $v ) {
			static $told = false; // WordPress may sanitize a new option twice
			$v = trim( (string) $v );
			if ( mb_strlen( $v ) >= 4 ) { // short is allowed: the wait after wrong tries is what slows guessing
				return $v;
			}
			if ( ! $told ) {
				$told = true;
				add_settings_error( 'log_gate_password', 'short', 'סיסמת האתר צריכה 4 תווים לפחות. הסיסמה הקודמת נשארה.' );
			}
			return log_gate_password();
		},
	] );
	add_settings_field( 'log_coming_soon', 'גישה לאתר', function () {
		printf(
			'<fieldset><label><input type="checkbox" name="log_coming_soon" id="log_coming_soon" value="1" %s> האתר סגור בסיסמה</label>'
			. '<p><label for="log_gate_password">הסיסמה</label><br><input type="text" class="regular-text code" dir="ltr" name="log_gate_password" id="log_gate_password" value="%s" autocomplete="off" spellcheck="false"></p>'
			. '<p class="description">מי שמקליד אותה רואה את האתר המלא, בלי חשבון, ונשאר בפנים %d יום באותו דפדפן. החלפת הסיסמה מוציאה את כולם.<br>מחוברים עם הרשאת עריכה נכנסים בלעדיה. ביום ההשקה מסירים את הסימון, והאתר נפתח לכולם.</p></fieldset>',
			checked( log_gate_on(), true, false ),
			esc_attr( log_gate_password() ),
			(int) LOG_GATE_DAYS
		);
	}, 'general' );
} );

// A reminder in the admin bar, so nobody forgets the public can't see the site.
add_action( 'admin_bar_menu', function ( WP_Admin_Bar $bar ) {
	if ( log_gate_on() && current_user_can( 'manage_options' ) ) {
		$bar->add_node( [
			'id'    => 'log-gate',
			'title' => 'האתר סגור בסיסמה',
			'href'  => admin_url( 'options-general.php#log_coming_soon' ),
		] );
	}
}, 100 );

add_action( 'template_redirect', function () {
	if ( ! log_gate_on() ) {
		return;
	}
	$preview = isset( $_GET['gate'] ); // editors can see what visitors get: /?gate
	// The brand book has its own lock (a WP page password) and is never indexed: its password is enough.
	if ( ! $preview && is_page( LOG_BRAND_BOOK_SLUG ) ) {
		return;
	}
	// While the gate stands nothing is indexed, and nothing is kept by a cache that could hand an opened
	// page to the next visitor.
	header( 'X-Robots-Tag: noindex, nofollow' );
	nocache_headers();
	defined( 'DONOTCACHEPAGE' ) || define( 'DONOTCACHEPAGE', true );
	if ( ! $preview && ( current_user_can( 'edit_posts' ) || log_gate_unlocked() ) ) {
		return;
	}

	$error = '';
	if ( 'POST' === ( $_SERVER['REQUEST_METHOD'] ?? '' ) && isset( $_POST['log_gate_password'] ) ) {
		$key   = 'log_gate_tries_' . md5( (string) ( $_SERVER['REMOTE_ADDR'] ?? '' ) );
		$tries = (int) get_transient( $key );
		$given = trim( (string) wp_unslash( $_POST['log_gate_password'] ) );
		if ( $tries >= LOG_GATE_TRIES ) {
			$error = 'wait';
		} elseif ( hash_equals( log_gate_token(), log_gate_token( $given ) ) ) {
			delete_transient( $key );
			setcookie( LOG_GATE_COOKIE, log_gate_token(), [
				'expires'  => time() + LOG_GATE_DAYS * DAY_IN_SECONDS,
				'path'     => COOKIEPATH ?: '/',
				'domain'   => (string) COOKIE_DOMAIN,
				'secure'   => is_ssl(),
				'httponly' => true,
				'samesite' => 'Lax',
			] );
			wp_safe_redirect( remove_query_arg( 'gate' ), 303 ); // back to the page they asked for
			exit;
		} else {
			set_transient( $key, $tries + 1, LOG_GATE_WAIT );
			$error = 'wrong';
		}
	}
	status_header( 401 );
	log_gate_page( $error );
	exit;
}, 0 );

/**
 * The REST API holds the site's content too. While the gate stands it answers editors (this runs before
 * WordPress drops a cookie login that came without a nonce, which is how the theme's own scripts call it),
 * visitors who unlocked, and the deploy route.
 */
add_filter( 'rest_authentication_errors', function ( $result ) {
	if ( is_wp_error( $result ) || ! log_gate_on() || current_user_can( 'edit_posts' ) || log_gate_unlocked() ) {
		return $result;
	}
	$route = untrailingslashit( (string) ( $GLOBALS['wp']->query_vars['rest_route'] ?? '' ) );
	if ( $route === '/log/v1/deploy' ) {
		return $result;
	}
	return new WP_Error( 'log_gate', 'האתר סגור בסיסמה.', [ 'status' => 401 ] );
}, 5 );

/**
 * The page is set like every opener on the site (LOG, 29.12.2026): one thin line across the window, the title standing on it,
 * one dot where it meets the hair, and under it a sentence and the way in.
 * Self-contained (inline CSS, the theme's self-hosted fonts, no script), so it never depends on the build.
 * Its colours and fonts are the theme's tokens: assets/brand/tokens.css, written from src/tokens/tokens.json.
 *
 * @param string $error '' on arrival, 'wrong' after a wrong password, 'wait' after too many.
 */
function log_gate_page( string $error = '' ): void {
	$fonts  = get_template_directory_uri() . '/assets/fonts/';
	$name   = get_bloginfo( 'name' );
	$file   = get_template_directory() . '/assets/brand/tokens.css';
	$tokens = is_readable( $file ) ? str_replace( '</', '', (string) file_get_contents( $file ) ) : '';
	if ( $tokens === '' ) { // another theme is active: the few values this page needs
		$tokens = ':root { --night: #13212f; --night-2: #1b2c3d; --night-line: #3a4e62; --night-deep: #0b131b; --night-ink: #f2f4f1; --night-muted: #a3b3bf; --works: #f89e2d; --logo-orange-deep: #f67b1c; --sign-ink: #15202b; --works-light: #fbc48a; --line-w: 1.5px; --rule-w: 1px; --r-control: 8px; --r-button: 999px; --font-display: \'Assistant\', system-ui, sans-serif; --font-headline: \'Rubik\', \'Assistant\', system-ui, sans-serif; --font-text: \'Assistant\', system-ui, sans-serif; --ease-out: cubic-bezier(.16, 1, .3, 1); }';
	}
	?>
<!doctype html>
<html lang="he-IL" dir="rtl">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex, nofollow">
<meta name="theme-color" content="#0b131b">
<title><?php echo esc_html( $name ); ?> · כניסה</title>
<link rel="preload" href="<?php echo esc_url( $fonts . 'rubik-hebrew.woff2' ); ?>" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="<?php echo esc_url( $fonts . 'assistant-hebrew.woff2' ); ?>" as="font" type="font/woff2" crossorigin>
<style>
@font-face { font-family: 'Rubik'; src: url('<?php echo esc_url( $fonts . 'rubik-hebrew.woff2' ); ?>') format('woff2'); font-weight: 300 900; font-display: swap; unicode-range: U+0307-0308, U+0590-05FF, U+200C-2010, U+20AA, U+25CC, U+FB1D-FB4F; }
@font-face { font-family: 'Rubik'; src: url('<?php echo esc_url( $fonts . 'rubik-latin.woff2' ); ?>') format('woff2'); font-weight: 300 900; font-display: swap; unicode-range: U+0000-00FF, U+2000-206F, U+20AC, U+2122, U+2212; }
@font-face { font-family: 'Assistant'; src: url('<?php echo esc_url( $fonts . 'assistant-hebrew.woff2' ); ?>') format('woff2'); font-weight: 200 800; font-display: swap; unicode-range: U+0307-0308, U+0590-05FF, U+200C-2010, U+20AA, U+25CC, U+FB1D-FB4F; }
@font-face { font-family: 'Assistant'; src: url('<?php echo esc_url( $fonts . 'assistant-latin.woff2' ); ?>') format('woff2'); font-weight: 200 800; font-display: swap; unicode-range: U+0000-00FF, U+2000-206F, U+20AC, U+2122, U+2212; }
<?php echo $tokens; // the theme's own generated file ?>

:root {
  --legend: var(--night-ink); --legend-muted: var(--night-muted); --hair: color-mix(in srgb, var(--night-ink) 38%, transparent);
  --gutter: clamp(20px, 5vw, 72px); --band: min(100vw - 2 * var(--gutter), 1640px); --g: clamp(2rem, 5vw, 5rem); --third: calc((var(--band) - 2 * var(--g)) / 3);
  --dot: 23px;
  color-scheme: dark;
}
*, *::before, *::after { box-sizing: border-box; }
body {
  margin: 0; min-height: 100vh; min-height: 100dvh; display: grid; grid-template-rows: auto minmax(0, 1fr) auto; overflow-x: clip;
  background: var(--night); color: var(--legend); font: 400 1.1875rem/1.55 var(--font-text); -webkit-font-smoothing: antialiased; text-rendering: optimizeLegibility;
}
body > * { width: var(--band); margin-inline: auto; }
::selection { background: var(--works); color: var(--night); }
:focus-visible { outline: 3px solid var(--works); outline-offset: 3px; }

/* The logo: the theme's log_logo(), white and orange on night (the same hooks as the theme's header.css). */
/* It stands where it stands on every page, beside the place of the menu's button (LOG, 29.12.2026: the logo never moves). */
.head { display: flex; align-items: center; height: 84px; padding-inline-start: calc(28px + clamp(1.25rem, 2vw, 2rem)); }
.logo { --logo-w: 6.25rem; --logo-a: var(--legend); --logo-b: var(--works); --logo-b-deep: var(--logo-orange-deep); display: inline-grid; width: var(--logo-w); color: var(--logo-a); }
.logo__mark { display: block; width: 100%; height: auto; }
.logo--text { width: auto; font: 700 1.5rem/1 var(--font-display); }

/* The line stands at the height it has on every page. The title's feet are on it, with the same air as what is under it. */
.sheet { display: grid; grid-template-rows: calc(55vh - 84px) auto; }
h1 { align-self: end; margin: 0 0 calc(var(--band) * .025 - .1175em); font: 900 min(calc((var(--band) - var(--third) - var(--g)) / 7.05), 9rem)/.92 var(--font-headline); }
.band { position: relative; padding-top: calc(var(--band) * .025); }
.h, .v, .dot { position: absolute; top: 0; }
.h { inset-inline: calc((var(--band) - 100vw) / 2); height: var(--line-w); background: var(--hair); transform-origin: 100% 50%; }
.v { left: calc(var(--third) + var(--g) / 2); bottom: 0; width: var(--line-w); background: var(--hair); transform-origin: 50% 0; }
.dot { left: calc(var(--third) + var(--g) / 2); width: var(--dot); height: var(--dot); margin: calc((var(--line-w) - var(--dot)) / 2); border-radius: 50%; background: var(--works); }
.lede { max-width: 30rem; margin: 0; color: var(--legend-muted); text-wrap: balance; }
.key { margin-top: 1.75rem; }
.key__row { display: flex; gap: 1.25rem; max-width: 30rem; }
.key input { flex: 1; min-width: 0; height: 3.25rem; padding: 0 1.1rem; border: 0; border-radius: 0; background: var(--night-2); color: var(--legend); font: 400 1.1875rem/1 var(--font-text); text-align: right; }
.key input::placeholder { color: var(--legend-muted); opacity: 1; }
.key input:focus { outline: var(--line-w) solid var(--legend); outline-offset: 0; }
.key__error { max-width: 30rem; margin: .75rem 0 0; text-wrap: balance; font: 600 1.1875rem/1.4 var(--font-display); color: var(--works); }
.go { flex: none; min-height: 3.25rem; padding: 0 1.65em; border: 0; border-radius: var(--r-button); background: none; box-shadow: inset 0 0 0 var(--line-w) color-mix(in srgb, var(--legend) 46%, transparent); color: var(--legend); font: 600 1.1875rem/1.2 var(--font-display); cursor: pointer; transition: box-shadow .3s var(--ease-out); }
.go:is(:hover, :focus-visible) { box-shadow: inset 0 0 0 var(--line-w) var(--legend); }
.foot { display: flex; align-items: center; min-height: 84px; font-size: 1rem; color: var(--legend-muted); }
.sr { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }
@media (max-width: 900px) {
  :root { --dot: 17px; }
  .head, .foot { min-height: 0; height: 68px; }
  .logo { --logo-w: 5.25rem; }
  .sheet { grid-template-rows: calc(48vh - 68px) auto; }
  h1 { margin-bottom: 16px; font-size: min(calc(var(--band) / 7.05), 6rem); }
  .band { padding-top: 22px; }
  .v { display: none; }
}
@media (max-width: 420px) { .key__row { flex-direction: column; } .key input { flex: none; } .go { align-self: start; } }

/* The sheet draws itself as on every page: the line from the start side, the dot last. Nothing moves under reduced motion,
   nor again when the page comes back with a wrong password. */
@media (prefers-reduced-motion: no-preference) {
  body:not(.is-back) :is(.h, .v) { animation: draw 1s cubic-bezier(.65, 0, .35, 1) .1s both; }
  body:not(.is-back) .v { animation-name: down; }
  body:not(.is-back) .dot { animation: land .6s cubic-bezier(.34, 1.56, .64, 1) 1s both; }
  body:not(.is-back) :is(h1, .lede, .key) { animation: arrive .9s cubic-bezier(.16, 1, .3, 1) .25s both; }
}
@keyframes draw { from { transform: scaleX(0); } }
@keyframes down { from { transform: scaleY(0); } }
@keyframes land { from { transform: scale(0); } }
@keyframes arrive { from { opacity: 0; transform: translateY(20px); } }
</style>
</head>
<body<?php echo $error ? ' class="is-back"' : ''; ?>>
<header class="head">
	<?php
	// The theme's wordmark. log_logo() returns '' if its SVG is missing; the name stands in then, and when another theme is active.
	$logo = function_exists( 'log_logo' ) ? log_logo( [ 'variant' => 'night', 'label' => $name ] ) : '';
	echo $logo !== '' ? $logo : '<div class="logo logo--text">' . esc_html( $name ) . '</div>'; // phpcs:ignore WordPress.Security.EscapeOutput -- built and escaped in log_logo()
	?>
</header>
<main class="sheet">
	<h1>כניסה למוזמנים</h1>
	<div class="band">
		<i class="h" aria-hidden="true"></i><i class="v" aria-hidden="true"></i><i class="dot" aria-hidden="true"></i>
		<p class="lede">האתר החדש עוד לא נפתח לציבור. קיבלתם מאיתנו סיסמה? מכאן נכנסים.</p>
		<form class="key" method="post">
			<label class="sr" for="log-gate-password">סיסמה</label>
			<div class="key__row">
				<input type="password" id="log-gate-password" name="log_gate_password" placeholder="סיסמה" required autofocus autocomplete="current-password" autocapitalize="none" spellcheck="false"<?php echo $error ? ' aria-invalid="true" aria-describedby="log-gate-error"' : ''; ?>>
				<button class="go" type="submit">כניסה</button>
			</div>
			<?php if ( $error ) : ?>
				<p class="key__error" id="log-gate-error" role="alert"><?php echo $error === 'wait' ? 'יותר מדי ניסיונות. חכו עשר דקות ונסו שוב.' : 'זו לא הסיסמה. בדקו אותיות גדולות וקטנות ונסו שוב.'; ?></p>
			<?php endif; ?>
		</form>
	</div>
</main>
<footer class="foot">© <?php echo esc_html( log_copyright_year() ); ?> <?php echo esc_html( $name ); ?></footer>
</body>
</html>
	<?php
}
