</main>

<?php
/**
 * Footer (spec v6 §6): the last junction, logo and a line about LOG, links to every level-2 page, both offices,
 * phone and email, LinkedIn and Instagram, accessibility statement, privacy and cookie policies,
 * cookie settings, copyright.
 */
$legal = array_filter( [
	'הצהרת נגישות'  => get_page_by_path( 'accessibility' ),
	'מדיניות פרטיות' => get_page_by_path( 'privacy' ),
	'מדיניות עוגיות' => get_page_by_path( 'cookies' ),
] );
?>
<footer class="site-footer">
	<?php if ( ! is_page( 'contact' ) ) { get_template_part( 'template-parts/video-bg', null, [ 'name' => 'footer-city', 'focus' => '50% 60%' ] ); } ?>
	<div class="site-footer__inner">
		<?php
		// The last junction, set like the openers: the legend stands on a thin line that runs edge to edge, and the one
		// orange dot sits where the hair between the footer's two columns meets it.
		?>
		<?php if ( ! is_page( 'contact' ) ) : ?>
			<div class="site-footer__lead">
				<a class="site-footer__cta" href="<?php echo esc_url( home_url( is_page( 'control' ) ? '/contact/?topic=control' : '/contact/' ) ); ?>"><span class="site-footer__cta-text"><?php echo log_title( log_text( 'header_cta', 'בואו נדבר', 'option' ) ); // phpcs:ignore WordPress.Security.EscapeOutput -- escaped in log_title() ?></span></a>
				<?php echo log_line( 'cross', [ 'class' => 'site-footer__junction' ] ); // phpcs:ignore WordPress.Security.EscapeOutput -- built in log_line() ?>
			</div>
		<?php endif; ?>

		<?php
		// One board in two columns, on one set of rows (pages.css), so every hair on the start side goes on, on the same
		// height, on the end side: where the site goes, and where LOG is. A row says one thing, and what it is at its end.
		$nav     = log_nav_items();
		$reach   = [];
		$contact = is_page( 'contact' ); // that page has just said all of this
		if ( ! $contact ) {
			$offices = log_offices();
			foreach ( $offices as $o ) {
				$map = $o['nav'] ?: ( $o['address'] ? 'https://www.google.com/maps/search/?api=1&query=' . rawurlencode( $o['address'] ) : '' );
				if ( $o['address'] ) { // the city is part of an address; where LOG wrote only a street, it is added
					$city    = str_contains( $o['address'], $o['name'] ) ? $o['address'] : $o['address'] . ', ' . $o['name'];
					$reach[] = [ '<span>' . esc_html( $city ) . '</span>', $map ? '<a class="office__nav" href="' . esc_url( $map ) . '" rel="noopener" target="_blank" aria-label="' . esc_attr( 'ניווט אל ' . $city . ', נפתח בחלון חדש' ) . '">ניווט</a>' : '' ];
				}
				if ( $o['phone'] ) {
					$reach[] = [ '<a href="tel:' . esc_attr( preg_replace( '/[^\d+]/', '', $o['phone'] ) ) . '"><bdi>' . esc_html( $o['phone'] ) . '</bdi></a>', 'טלפון' ];
				}
			}
			ob_start();
			get_template_part( 'template-parts/social' );
			$social = trim( ob_get_clean() );
			$email  = log_option( 'email' );
			$mail   = $email ? '<a href="mailto:' . esc_attr( $email ) . '">' . esc_html( $email ) . '</a>' : '';
			if ( $mail && $social && count( $offices ) > 1 ) { // two offices fill the board: the mail and the networks share a row
				$reach[] = [ $mail, $social ];
			} else {
				if ( $mail ) { $reach[] = [ $mail, 'מייל' ]; }
				if ( $social ) { $reach[] = [ $social, 'ברשתות' ]; }
			}
		}
		$rows = max( count( $nav ), count( $reach ) + 1 ); // the logo always has a row of its own at least
		?>
		<div class="site-footer__board" style="--rows:<?php echo $rows; ?>;--used:<?php echo count( $reach ); ?>">
			<nav class="site-footer__col" aria-labelledby="footer-board-label">
				<p class="site-footer__ask" id="footer-board-label">לאן עכשיו?</p>
				<ul>
					<?php $distances = log_nav_distances(); foreach ( $nav as $i => [ $label, $url ] ) : ?>
						<li><a class="site-footer__row" href="<?php echo esc_url( $url ); ?>"><?php echo log_route_shield( $i + 1 ); ?><span class="site-footer__dest"><?php echo esc_html( $label ); ?></span><span class="site-footer__what"><?php echo esc_html( $distances[ $i ] ?? '' ); ?></span></a></li>
					<?php endforeach; ?>
				</ul>
			</nav>
			<div class="site-footer__col site-footer__col--us">
				<?php if ( $reach ) : ?>
					<p class="site-footer__ask">איפה אנחנו?</p>
					<ul>
						<?php foreach ( $reach as [ $say, $what ] ) : // escaped above ?>
							<li class="site-footer__row"><?php echo $say; ?><?php echo str_starts_with( $what, '<' ) ? $what : '<span class="site-footer__what">' . $what . '</span>'; ?></li>
						<?php endforeach; ?>
					</ul>
				<?php endif; ?>
				<div class="site-footer__brand<?php echo $reach && $rows - count( $reach ) < 2 ? ' site-footer__brand--row' : ''; ?>">
					<?php get_template_part( 'template-parts/logo', null, [ 'variant' => 'night' ] ); ?>
					<p class="site-footer__line"><?php echo esc_html( log_text( 'footer_line', 'מתכננים. מחברים. מובילים.', 'option' ) ); ?></p>
				</div>
			</div>
		</div>

		<?php // It stands still: at the very foot of the page there may be no scroll left to draw it with. ?>
		<?php echo log_line( 'solid', [ 'class' => 'site-footer__end', 'draw' => '' ] ); // phpcs:ignore WordPress.Security.EscapeOutput -- built in log_line() ?>
		<nav class="site-footer__nav" aria-label="מדיניות ונגישות">
			<ul class="site-footer__list">
				<?php foreach ( $legal as $label => $p ) : ?><li><a href="<?php echo esc_url( get_permalink( $p ) ); ?>"><?php echo esc_html( $label ); ?></a></li><?php endforeach; ?>
				<li><button type="button" class="link-button" data-cookie-settings>הגדרות עוגיות</button></li>
			</ul>
			<p class="site-footer__copy">© <?php echo esc_html( date_i18n( 'Y' ) ); ?> לוג ניהול פרויקטים בע"מ<span class="site-footer__credit" dir="ltr">created by <a href="https://itaycode.com" rel="noopener" target="_blank">com-mando</a></span></p>
		</nav>
	</div>
</footer>

<?php get_template_part( 'template-parts/cookie-banner' ); ?>
<?php wp_footer(); ?>
</body>
</html>
