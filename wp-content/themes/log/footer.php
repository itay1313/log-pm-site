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
				<a class="site-footer__cta" href="<?php echo esc_url( home_url( is_page( 'control' ) ? '/contact/?topic=control' : '/contact/' ) ); ?>"><span class="site-footer__cta-text"><?php echo log_title( log_text( 'header_cta', 'בואו נדבר', 'option' ) ); // phpcs:ignore WordPress.Security.EscapeOutput -- escaped in log_title() ?></span><i class="arrow" aria-hidden="true"></i></a>
				<?php echo log_line( 'cross', [ 'class' => 'site-footer__junction' ] ); // phpcs:ignore WordPress.Security.EscapeOutput -- built in log_line() ?>
			</div>
		<?php endif; ?>

		<?php // The destination board: every level-2 page as a row of the last guide sign, with what lies down each road. ?>
		<nav class="site-footer__board" aria-labelledby="footer-board-label">
			<p class="site-footer__ask" id="footer-board-label">לאן עכשיו?</p>
			<ul>
				<?php $distances = log_nav_distances(); foreach ( log_nav_items() as $i => [ $label, $url ] ) : ?>
					<li><a href="<?php echo esc_url( $url ); ?>"><?php echo log_route_shield( $i + 1 ); ?><span class="site-footer__dest"><?php echo esc_html( $label ); ?></span><span class="site-footer__dist"><?php echo esc_html( $distances[ $i ] ?? '' ); ?></span><i class="arrow" aria-hidden="true"></i></a></li>
				<?php endforeach; ?>
			</ul>
		</nav>

		<div class="site-footer__side">
			<div class="site-footer__brand">
				<?php get_template_part( 'template-parts/logo', null, [ 'variant' => 'night' ] ); ?>
				<p class="site-footer__line"><?php echo esc_html( log_text( 'footer_line', 'מתכננים. מחברים. מובילים.', 'option' ) ); ?></p>
			</div>
			<?php if ( ! is_page( 'contact' ) ) : // that page has just said all of this ?>
			<?php if ( $offices = log_offices() ) : ?>
				<div class="site-footer__offices">
					<?php foreach ( $offices as $office ) { get_template_part( 'template-parts/office', null, $office ); } ?>
				</div>
			<?php endif; ?>
			<div class="site-footer__contact">
				<?php if ( $email = log_option( 'email' ) ) : ?><a href="mailto:<?php echo esc_attr( $email ); ?>"><?php echo esc_html( $email ); ?></a><?php endif; ?>
				<?php get_template_part( 'template-parts/social' ); ?>
			</div>
			<?php endif; ?>
		</div>

		<?php echo log_line( 'solid', [ 'class' => 'site-footer__end' ] ); // phpcs:ignore WordPress.Security.EscapeOutput -- built in log_line() ?>
		<nav class="site-footer__nav" aria-label="מדיניות ונגישות">
			<ul class="site-footer__list">
				<?php foreach ( $legal as $label => $p ) : ?><li><a href="<?php echo esc_url( get_permalink( $p ) ); ?>"><?php echo esc_html( $label ); ?></a></li><?php endforeach; ?>
				<li><button type="button" class="link-button" data-cookie-settings>הגדרות עוגיות</button></li>
			</ul>
			<p class="site-footer__copy">© <?php echo esc_html( date_i18n( 'Y' ) ); ?> לוג ניהול פרויקטים בע"מ<span class="site-footer__credit">נתוני המפה: <a href="https://www.openstreetmap.org/copyright" rel="noopener" target="_blank">OpenStreetMap</a></span><span class="site-footer__credit" dir="ltr">created by <a href="https://itaycode.com" rel="noopener" target="_blank">com-mando</a></span></p>
		</nav>
	</div>
</footer>

<?php get_template_part( 'template-parts/cookie-banner' ); ?>
<?php wp_footer(); ?>
</body>
</html>
