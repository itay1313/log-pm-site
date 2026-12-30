<!doctype html>
<html <?php language_attributes(); ?>>
<head>
	<meta charset="<?php bloginfo( 'charset' ); ?>">
	<meta name="viewport" content="width=device-width, initial-scale=1">
	<?php // Every page opens on night: the window is dark before the CSS arrives, and a phone's own bars take the page's colour (night-deep on the home page, night elsewhere; tokens.json). ?>
	<meta name="color-scheme" content="dark">
	<meta name="theme-color" content="<?php echo is_front_page() ? '#0b131b' : '#13212f'; ?>">
	<?php // --page: the page's real width, scrollbar not counted. --line-w: whole pixels of this screen. The dots and ticks take the line's parity, so each sits exactly on its middle (base.css). ?>
	<script>(function(h){var s=h.style,o=0,q=0;function w(){var d=devicePixelRatio||1,p=h.getBoundingClientRect().width,n=Math.max(1,Math.round(1.4*d)),k,m,v={dot:10,'dot-s':8,'dot-l':14,tick:14,'tick-s':12};if(p&&(p!==o||d!==q)){s.setProperty('--page',(o=p)+'px');m=Math.round(Math.min(27,Math.max(16,.017*Math.min(1600,p-2*Math.min(88,Math.max(20,.05*p)))))*d);s.setProperty('--dot-x',(m+(m-n&1))/d+'px')}if(d===q)return;q=d;s.setProperty('--line-w',n/d+'px');s.setProperty('--circ-w',100*n/d);for(k in v){m=Math.round(v[k]*d);s.setProperty('--'+k,(m+(m-n&1))/d+'px')}}w();addEventListener('resize',w);if(window.ResizeObserver)new ResizeObserver(w).observe(h);try{if(!matchMedia('(prefers-reduced-motion: reduce)').matches){h.classList.add('motion');if(!sessionStorage.getItem('log-logo'))h.classList.add('logo-intro')<?php echo is_front_page() ? ";if(!sessionStorage.getItem('log-ra'))h.classList.add('ra-intro')" : ''; ?>}var c=sessionStorage.getItem('log-cover');if(c!==null){h.style.setProperty('--cover-title',JSON.stringify(c));h.classList.add('is-covered')}}catch(e){}})(document.documentElement)</script>
	<?php wp_head(); ?>
</head>
<body <?php body_class(); ?>>
<?php wp_body_open(); ?>
<?php
// The home's opening (inc/roundabout.php) stands before everything, so no browser paints the header first and covers it
// a moment later. It shows once per visit, with motion allowed; otherwise it stays hidden markup.
if ( is_front_page() ) {
	echo log_roundabout(); // phpcs:ignore WordPress.Security.EscapeOutput -- built in log_roundabout()
}
?>
<a class="skip-link" href="#main">דילוג לתוכן</a>
<?php get_template_part( 'template-parts/cookie-banner' ); // here and not at the foot: it lies over the page, so the keyboard meets it first ?>

<?php
/**
 * The gantry (spec v6 §6): the menu and the logo on the start side, the two worlds round LOG's O on the end side (LOG,
 * 27.12.2026). The header hangs over every page: transparent over the map and the title band, a solid navy bar once the
 * page moves. On phones the two worlds leave the header and ride the bottom edge of the screen.
 */
$nav = log_nav_items();
?>
<header class="site-header" id="top">
	<div class="site-header__inner">
		<button class="menu-toggle" type="button" aria-label="תפריט" aria-expanded="false" aria-controls="site-menu" aria-haspopup="dialog"><span class="menu-toggle__lines" aria-hidden="true"><i></i><i></i><i></i></span></button>
		<a class="site-header__logo" href="<?php echo esc_url( home_url( '/' ) ); ?>" aria-label="לוג ניהול פרויקטים – לעמוד הבית">
			<?php get_template_part( 'template-parts/logo', null, [ 'variant' => 'night', 'animate' => true, 'label' => '' ] ); ?>
		</a>

		<?php get_template_part( 'template-parts/twin-nav' ); ?>

	</div>
</header>

<?php
// The menu is a night sheet with one line on it. The names stand in a column; the one you point at stands on the thin
// line, which ends at the orange dot in a field of dots, and the field draws what lies down that road (src/menu.js).
// The top bar repeats the header to the pixel, so the logo and the button stay where they were.
?>
<dialog class="gantry" id="site-menu" aria-label="תפריט">
	<div class="gantry__plate">
		<div class="gantry__sheet">
			<canvas class="gantry__field" aria-hidden="true" data-points="<?php echo esc_attr( wp_json_encode( log_project_points() ) ); ?>"></canvas>
			<div class="gantry__top">
				<button class="gantry__close" type="button" aria-label="סגירת התפריט" autofocus><span class="menu-toggle__lines" aria-hidden="true"><i></i><i></i></span></button>
				<a class="site-header__logo" href="<?php echo esc_url( home_url( '/' ) ); ?>" aria-label="לוג ניהול פרויקטים – לעמוד הבית"><?php get_template_part( 'template-parts/logo', null, [ 'variant' => 'night', 'label' => '' ] ); ?></a>
			</div>

			<nav class="gantry__nav" aria-label="ניווט ראשי">
				<ul class="dest" style="--n:<?php echo count( $nav ); ?>">
					<?php foreach ( $nav as [ $label, $url, $current, $draw ] ) : ?>
						<li>
							<a class="dest__row" href="<?php echo esc_url( $url ); ?>" data-draw="<?php echo esc_attr( $draw ); ?>"<?php echo $current ? ' aria-current="page"' : ''; ?>>
								<span class="dest__name"><span><?php echo esc_html( $label ); ?></span></span>
								<?php $say = $current ? 'אתם כאן' : ( 'projects' === $draw && ( $count = log_site_stats()['projects'] ?? 0 ) ? number_format_i18n( $count ) . ' פרויקטים' : '' ); // LOG's drawing: a small word beside the name the line is under ?>
								<?php if ( $say ) : ?><span class="dest__say" aria-hidden="true"><?php echo esc_html( $say ); ?></span><?php endif; ?>
							</a>
						</li>
					<?php endforeach; ?>
				</ul>
			</nav>
			<div class="gantry__stage" aria-hidden="true"></div>

			<div class="gantry__foot">
				<?php get_search_form(); ?>
				<div class="gantry__reach">
				<?php foreach ( log_offices() as $office ) : if ( ! $office['phone'] ) { continue; } ?>
					<a href="tel:<?php echo esc_attr( preg_replace( '/[^\d+]/', '', $office['phone'] ) ); ?>" aria-label="<?php echo esc_attr( $office['name'] . ' ' . $office['phone'] ); ?>"><bdi><?php echo esc_html( $office['phone'] ); ?></bdi></a>
				<?php endforeach; ?>
				<?php if ( $email = log_option( 'email' ) ) : ?><a href="mailto:<?php echo esc_attr( $email ); ?>"><?php echo esc_html( $email ); ?></a><?php endif; ?>
				</div>
			</div>
		</div>
	</div>
</dialog>

<main id="main" class="site-main">
