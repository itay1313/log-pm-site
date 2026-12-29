</main>

<?php
/**
 * Footer (spec v6 §6): the last junction, phone and email, the offices, the way to the form, the networks, links to every
 * level-2 page, logo and a line about LOG, accessibility statement, privacy and cookie policies,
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
		// The page's end is the talk itself (itay, 29.12.2026): how to reach LOG has the wide side and the large figures, and where
		// the site goes, "לאן עכשיו?", stands beside it on the narrow third. Both on one set of rows (pages.css), so every hair on
		// one side goes on, on the same height, on the other.
		$contact = is_page( 'contact' ); // that page has just said how to reach LOG
		$nav     = [];
		foreach ( log_nav_items() as $i => $item ) {
			if ( $item[3] !== 'contact' ) { $nav[ $i ] = $item; }
		}
		$distances = log_nav_distances();
		$reach     = []; // [ what is said, what it is at the row's end, large ]
		if ( ! $contact ) {
			$offices = log_offices();
			$tel     = static fn( string $n ) => '<a href="tel:' . esc_attr( preg_replace( '/[^\d+]/', '', $n ) ) . '"><bdi>' . esc_html( $n ) . '</bdi></a>';
			$main    = current( array_filter( array_column( $offices, 'phone' ) ) );
			$email   = log_option( 'email' );
			if ( $main ) { $reach[] = [ $tel( $main ), 'טלפון', true ]; }
			if ( $email ) { $reach[] = [ '<a href="mailto:' . esc_attr( $email ) . '"><bdi>' . esc_html( $email ) . '</bdi></a>', 'מייל', true ]; }
			foreach ( $offices as $o ) {
				if ( ! $o['address'] ) { continue; }
				$map     = $o['nav'] ?: 'https://www.google.com/maps/search/?api=1&query=' . rawurlencode( $o['address'] );
				$city    = str_contains( $o['address'], $o['name'] ) ? $o['address'] : $o['address'] . ', ' . $o['name']; // the city is part of an address; where LOG wrote only a street, it is added
				$own     = $o['phone'] && $o['phone'] !== $main ? '<span class="site-footer__also">' . $tel( $o['phone'] ) . '</span>' : '';
				$reach[] = [ '<span>' . esc_html( $city ) . $own . '</span>', '<a class="office__nav" href="' . esc_url( $map ) . '" rel="noopener" target="_blank" aria-label="' . esc_attr( 'ניווט אל ' . $city . ', נפתח בחלון חדש' ) . '">ניווט</a>', false ];
			}
			ob_start();
			get_template_part( 'template-parts/social' );
			$reach[] = [ '<a class="btn btn--primary" href="' . esc_url( home_url( is_page( 'control' ) ? '/contact/?topic=control' : '/contact/' ) ) . '">כתבו לנו</a>', trim( ob_get_clean() ), false ];
		}
		?>
		<div class="site-footer__board<?php echo $contact ? ' site-footer__board--on' : ''; ?>" style="--rows:<?php echo max( count( $nav ), count( $reach ) ); ?>">
			<?php if ( $reach ) : ?>
				<div class="site-footer__col site-footer__col--us">
					<p class="site-footer__ask">בטלפון, במייל או אצלנו במשרד.</p>
					<ul>
						<?php foreach ( $reach as [ $say, $what, $large ] ) : // escaped above ?>
							<li class="site-footer__row<?php echo $large ? ' site-footer__row--large' : ''; ?>"><?php echo $say; ?><?php echo $what === '' || str_starts_with( $what, '<' ) ? $what : '<span class="site-footer__what">' . $what . '</span>'; ?></li>
						<?php endforeach; ?>
					</ul>
				</div>
			<?php endif; ?>
			<nav class="site-footer__col site-footer__col--on" aria-labelledby="footer-board-label">
				<p class="site-footer__ask" id="footer-board-label">לאן עכשיו?</p>
				<ul>
					<?php foreach ( $nav as $i => [ $label, $url ] ) : ?>
						<li><a class="site-footer__row" href="<?php echo esc_url( $url ); ?>"><span class="site-footer__dest"><?php echo esc_html( $label ); ?></span><span class="site-footer__what"><?php echo esc_html( $distances[ $i ] ?? '' ); ?></span></a></li>
					<?php endforeach; ?>
				</ul>
			</nav>
		</div>

		<div class="site-footer__brand">
			<?php get_template_part( 'template-parts/logo', null, [ 'variant' => 'night' ] ); ?>
			<p class="site-footer__line"><?php echo esc_html( log_text( 'footer_line', 'מתכננים. מחברים. מובילים.', 'option' ) ); ?></p>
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
