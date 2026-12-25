<!doctype html>
<html <?php language_attributes(); ?>>
<head>
	<meta charset="<?php bloginfo( 'charset' ); ?>">
	<meta name="viewport" content="width=device-width, initial-scale=1">
	<?php // Every page opens on night: the window is dark before the CSS arrives, and a phone's own bars take the page's colour (night-deep on the home page, night elsewhere; tokens.json). ?>
	<meta name="color-scheme" content="dark">
	<meta name="theme-color" content="<?php echo is_front_page() ? '#0b131b' : '#13212f'; ?>">
	<script>(function(h){try{if(!matchMedia('(prefers-reduced-motion: reduce)').matches){h.classList.add('motion');if(!sessionStorage.getItem('log-logo'))h.classList.add('logo-intro')<?php echo is_front_page() ? ";if(!sessionStorage.getItem('log-ra'))h.classList.add('ra-intro')" : ''; ?>}var c=sessionStorage.getItem('log-cover');if(c!==null){h.style.setProperty('--cover-title',JSON.stringify(c));h.classList.add('is-covered')}}catch(e){}})(document.documentElement)</script>
	<?php wp_head(); ?>
</head>
<body <?php body_class(); ?>>
<?php wp_body_open(); ?>
<?php
// The home's opening (inc/roundabout.php) stands before everything, so no browser paints the header first and covers it
// a moment later. It shows once per visit, with motion allowed; otherwise it stays hidden markup.
if ( is_front_page() ) {
	echo log_roundabout( 'home' ); // phpcs:ignore WordPress.Security.EscapeOutput -- built in log_roundabout()
}
?>
<a class="skip-link" href="#main">דילוג לתוכן</a>

<?php
/**
 * The gantry (spec v6 §6): logo, the two worlds as a lane split, and the menu. The header hangs over every
 * page: transparent over the map and the title band, a solid navy bar once the page moves. One outlined
 * control in it, the menu; "talk to us" is a plain link with the arrow.
 * On phones the lane split leaves the header and rides the bottom edge of the screen.
 */
$nav       = log_nav_items();
$distances = log_nav_distances();
?>
<header class="site-header" id="top">
	<div class="site-header__inner">
		<a class="site-header__logo" href="<?php echo esc_url( home_url( '/' ) ); ?>" aria-label="לוג ניהול פרויקטים – לעמוד הבית">
			<?php get_template_part( 'template-parts/logo', null, [ 'variant' => 'night', 'animate' => true, 'label' => '' ] ); ?>
		</a>

		<?php get_template_part( 'template-parts/twin-nav' ); ?>

		<div class="site-header__tools">
			<a class="site-header__talk" href="<?php echo esc_url( home_url( '/contact/' ) ); ?>"><?php echo esc_html( log_text( 'header_cta', 'בואו נדבר', 'option' ) ); ?><i class="arrow" aria-hidden="true"></i></a>
			<button class="menu-toggle" type="button" aria-expanded="false" aria-controls="site-menu" aria-haspopup="dialog">
				<span class="menu-toggle__label">תפריט</span>
				<span class="menu-toggle__lanes" aria-hidden="true"><i></i><i></i></span>
			</button>
		</div>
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
				<a class="site-header__logo" href="<?php echo esc_url( home_url( '/' ) ); ?>" aria-label="לוג ניהול פרויקטים – לעמוד הבית"><?php get_template_part( 'template-parts/logo', null, [ 'variant' => 'night', 'label' => '' ] ); ?></a>
				<button class="gantry__close" type="button" autofocus><span>סגירה</span><i class="icon icon--close" aria-hidden="true"></i></button>
			</div>

			<nav class="gantry__nav" aria-label="ניווט ראשי">
				<ul class="dest">
					<?php foreach ( $nav as $i => [ $label, $url, $current, $draw ] ) : ?>
						<li>
							<a class="dest__row" href="<?php echo esc_url( $url ); ?>" data-draw="<?php echo esc_attr( $draw ); ?>"<?php echo $current ? ' aria-current="page"' : ''; ?>>
								<span class="dest__name"><span><?php echo esc_html( $label ); ?></span></span>
								<span class="dest__dist"><?php echo esc_html( $current ? 'אתם כאן' : ( $draw === 'contact' ? log_text( 'header_cta', 'בואו נדבר', 'option' ) : ( $distances[ $i ] ?? '' ) ) ); ?></span>
							</a>
						</li>
					<?php endforeach; ?>
				</ul>
			</nav>
			<div class="gantry__stage" aria-hidden="true"></div>

			<div class="gantry__foot">
				<?php get_search_form(); ?>
				<?php foreach ( log_offices() as $office ) : if ( ! $office['phone'] ) { continue; } ?>
					<a href="tel:<?php echo esc_attr( preg_replace( '/[^\d+]/', '', $office['phone'] ) ); ?>" aria-label="<?php echo esc_attr( $office['name'] . ' ' . $office['phone'] ); ?>"><bdi><?php echo esc_html( $office['phone'] ); ?></bdi></a>
				<?php endforeach; ?>
				<?php if ( $email = log_option( 'email' ) ) : ?><a href="mailto:<?php echo esc_attr( $email ); ?>"><?php echo esc_html( $email ); ?></a><?php endif; ?>
			</div>
		</div>
	</div>
</dialog>

<main id="main" class="site-main">
