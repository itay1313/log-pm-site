</main>

<?php
/**
 * Footer (spec v6 §6): the last junction, phone and email, the offices, the way to the form, the networks, links to every
 * level-2 page, accessibility statement, privacy and cookie policies,
 * cookie settings, copyright.
 */
$legal = array_filter( [
	'הצהרת נגישות'  => get_page_by_path( 'accessibility' ),
	'מדיניות פרטיות' => get_page_by_path( 'privacy' ),
	'מדיניות עוגיות' => get_page_by_path( 'cookies' ),
] );
?>
<?php
$contact = is_page( 'contact' ); // that page has just said how to reach LOG
$form    = home_url( is_page( 'control' ) ? '/contact/?topic=control' : ( is_singular( 'log_project' ) ? '/contact/?topic=business&project=' . get_post_field( 'post_name', get_queried_object_id() ) : '/contact/' ) ); // the form knows what the talk is about
$offices = log_offices();
$tel     = static fn( string $n ): string => 'tel:' . preg_replace( '/[^\d+]/', '', $n );
$main    = current( array_filter( array_column( $offices, 'phone' ) ) );
$email   = log_option( 'email' );
?>
<footer class="site-footer<?php echo $contact ? ' site-footer--on' : ''; ?>">
	<?php // The city at night under the last words, on every page that has no film of its own. ?>
	<?php if ( ! $contact && ! is_front_page() && ! is_post_type_archive( 'log_job' ) ) { get_template_part( 'template-parts/video-bg', null, [ 'name' => 'footer-city', 'focus' => '50% 60%' ] ); } ?>
	<div class="site-footer__inner">
		<?php // The page's end is the talk itself (itay, 29.12.2026), set as the page began: the call on the line, how to reach LOG on the wide side, where to go next on the narrow one. ?>
		<?php if ( ! $contact ) : ?>
			<a class="site-footer__cta" href="<?php echo esc_url( $form ); ?>"><span class="site-footer__cta-text"><?php echo log_title( log_text( 'header_cta', 'בואו נדבר', 'option' ) ); // phpcs:ignore WordPress.Security.EscapeOutput -- escaped in log_title() ?></span></a>
		<?php endif; ?>
		<div class="site-footer__board">
			<?php if ( ! $contact ) : ?>
				<i class="site-footer__h" aria-hidden="true"></i><i class="site-footer__v" aria-hidden="true"></i><i class="site-footer__dot" aria-hidden="true"></i>
				<div class="site-footer__us">
					<?php if ( $main ) : ?><a class="site-footer__large" href="<?php echo esc_url( $tel( $main ) ); ?>"><bdi><?php echo esc_html( $main ); ?></bdi></a><?php endif; ?>
					<?php if ( $email ) : ?><a class="site-footer__large" href="mailto:<?php echo esc_attr( $email ); ?>"><bdi><?php echo esc_html( $email ); ?></bdi></a><?php endif; ?>
					<?php foreach ( $offices as $o ) : // an address leads to the way there ?>
						<?php
						if ( ! $o['address'] ) {
							continue;
						}
						$city = str_contains( $o['address'], $o['name'] ) ? $o['address'] : $o['address'] . ', ' . $o['name']; // the city is part of an address; where LOG wrote only a street, it is added
						$map  = $o['nav'] ?: 'https://www.google.com/maps/search/?api=1&query=' . rawurlencode( $o['address'] );
						?>
						<a class="site-footer__where" href="<?php echo esc_url( $map ); ?>" rel="noopener" target="_blank"><?php echo esc_html( $city ); ?><span class="screen-reader-text">, ניווט, נפתח בחלון חדש</span></a>
						<?php if ( $o['phone'] && $o['phone'] !== $main ) : ?><a class="site-footer__where" href="<?php echo esc_url( $tel( $o['phone'] ) ); ?>"><bdi><?php echo esc_html( $o['phone'] ); ?></bdi></a><?php endif; ?>
					<?php endforeach; ?>
					<div class="site-footer__write">
						<a class="btn btn--primary" href="<?php echo esc_url( $form ); ?>">כתבו לנו</a>
						<?php get_template_part( 'template-parts/social' ); ?>
					</div>
				</div>
			<?php endif; ?>
			<nav class="site-footer__on" aria-labelledby="footer-board-label">
				<p class="site-footer__ask" id="footer-board-label">לאן עכשיו?</p>
				<ul>
					<?php foreach ( log_nav_items() as [ $label, $url, , $drawing ] ) : if ( $drawing === 'contact' ) { continue; } ?>
						<li><a href="<?php echo esc_url( $url ); ?>"><?php echo esc_html( $label ); ?></a></li>
					<?php endforeach; ?>
				</ul>
			</nav>
		</div>

		<nav class="site-footer__nav" aria-label="מדיניות ונגישות">
			<ul class="site-footer__list">
				<?php foreach ( $legal as $label => $p ) : ?><li><a href="<?php echo esc_url( get_permalink( $p ) ); ?>"><?php echo esc_html( $label ); ?></a></li><?php endforeach; ?>
				<li><button type="button" class="link-button" data-cookie-settings>הגדרות עוגיות</button></li>
				<li><button type="button" class="link-button" data-rest aria-pressed="false" hidden>עצירת התנועה</button></li>
			</ul>
			<p class="site-footer__copy">© <?php echo esc_html( log_copyright_year() ); ?> לוג ניהול פרויקטים בע"מ<span class="site-footer__credit" dir="ltr">created by <a href="https://itaycode.com" rel="noopener" target="_blank">com-mando</a></span></p>
		</nav>
	</div>
</footer>

<?php wp_footer(); ?>
</body>
</html>
