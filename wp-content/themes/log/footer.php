</main>

<?php
/**
 * Footer: the page's ending as LOG drew it (29.12.2026): the call on the line, phone, mail and address in one large size on the
 * wide side, four pages with a word on each on the last third, the film under the line only, and one round button that stops it.
 * Contact has just said all that, so only the ways on are left there. Policies and the year close every page.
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
<footer class="site-footer <?php echo $contact ? 'site-footer--on' : 'site-footer--end'; ?>">
	<div class="site-footer__inner">
		<?php if ( $contact ) : ?>
			<div class="site-footer__board">
				<nav class="site-footer__on" aria-labelledby="footer-board-label">
					<p class="site-footer__ask" id="footer-board-label">לאן עכשיו?</p>
					<ul>
						<?php foreach ( log_nav_items() as [ $label, $url, , $drawing ] ) : if ( $drawing === 'contact' ) { continue; } ?>
							<li><a href="<?php echo esc_url( $url ); ?>"><?php echo esc_html( $label ); ?></a></li>
						<?php endforeach; ?>
					</ul>
				</nav>
			</div>
		<?php else : ?>
			<?php
			$count = static fn( string $type ): int => (int) ( wp_count_posts( $type )->publish ?? 0 );
			$say   = static fn( int $n, string $one, string $many ): string => $n > 1 ? "$n $many" : ( $n === 1 ? $one : '' ); // nothing to count, nothing said
			$notes = [ // the four names LOG drew, and the word on each
				'projects' => $say( count( log_public_projects() ), 'פרויקט אחד', 'פרויקטים' ), // the projects page's own count: a published project may still be hidden
				'control'  => 'הבקרה הלאומית בהתחדשות עירונית',
				'about'    => 'האנשים, הערכים, המשרדים',
				'careers'  => $say( $count( 'log_job' ), 'משרה פתוחה אחת', 'משרות פתוחות' ),
			];
			?>
			<div class="site-footer__top">
				<a class="site-footer__cta" href="<?php echo esc_url( $form ); ?>"><span class="site-footer__cta-text"><?php echo log_title( log_text( 'header_cta', 'בואו נדבר', 'option' ) ); // phpcs:ignore WordPress.Security.EscapeOutput -- escaped in log_title() ?></span></a>
				<button type="button" class="site-footer__rest" data-rest aria-pressed="false" aria-label="עצירת התנועה" hidden><svg viewBox="0 0 16 16" width="16" height="16" fill="currentColor" aria-hidden="true"><path class="is-moving" d="M2 1h3.5v14H2zM10.5 1H14v14h-3.5z"/><path class="is-still" d="M3 1v14l11-7z"/></svg></button>
			</div>
			<div class="site-footer__board">
				<?php get_template_part( 'template-parts/video-bg', null, [ 'name' => 'footer-city' ] ); ?>
				<i class="site-footer__h" aria-hidden="true"></i><i class="site-footer__v" aria-hidden="true"></i><i class="site-footer__dot" aria-hidden="true"></i>
				<div class="site-footer__us">
					<p class="site-footer__row site-footer__lead">כתבו לנו, תתקשרו, או תבואו לבקר.</p>
					<?php if ( $main ) : ?><p class="site-footer__row"><a class="site-footer__large" href="<?php echo esc_url( $tel( $main ) ); ?>"><bdi><?php echo esc_html( $main ); ?></bdi></a></p><?php endif; ?>
					<?php if ( $email ) : ?><p class="site-footer__row"><a class="site-footer__large" href="mailto:<?php echo esc_attr( $email ); ?>"><bdi><?php echo esc_html( $email ); ?></bdi></a></p><?php endif; ?>
					<?php foreach ( $offices as $o ) : // an address leads to the way there ?>
						<?php
						if ( ! $o['address'] ) {
							continue;
						}
						$city = str_contains( $o['address'], $o['name'] ) ? $o['address'] : $o['address'] . ', ' . $o['name']; // the city is part of an address; where LOG wrote only a street, it is added
						$map  = $o['nav'] ?: 'https://www.google.com/maps/search/?api=1&query=' . rawurlencode( $o['address'] );
						?>
						<p class="site-footer__row"><a class="site-footer__large" href="<?php echo esc_url( $map ); ?>" rel="noopener" target="_blank"><?php echo esc_html( $city ); ?><span class="screen-reader-text">, ניווט, נפתח בחלון חדש</span></a></p>
					<?php endforeach; ?>
				</div>
				<nav class="site-footer__on" aria-label="המשך באתר">
					<ul>
						<?php foreach ( log_nav_items() as [ $label, $url, , $drawing ] ) : if ( ! isset( $notes[ $drawing ] ) ) { continue; } ?>
							<li class="site-footer__row"><a href="<?php echo esc_url( $url ); ?>"><span class="site-footer__name"><?php echo esc_html( $label ); ?></span> <span class="site-footer__note"><?php echo esc_html( $notes[ $drawing ] ); ?></span></a></li>
						<?php endforeach; ?>
					</ul>
				</nav>
			</div>
		<?php endif; ?>

		<nav class="site-footer__nav" aria-label="מדיניות ונגישות">
			<ul class="site-footer__list">
				<?php foreach ( $legal as $label => $p ) : ?><li><a href="<?php echo esc_url( get_permalink( $p ) ); ?>"><?php echo esc_html( $label ); ?></a></li><?php endforeach; ?>
				<li><button type="button" class="link-button" data-cookie-settings>הגדרות עוגיות</button></li>
				<?php if ( $contact ) : ?><li><button type="button" class="link-button" data-rest aria-pressed="false" hidden>עצירת התנועה</button></li><?php endif; ?>
			</ul>
			<p class="site-footer__copy">© <?php echo esc_html( log_copyright_year() ); ?> לוג ניהול פרויקטים בע"מ<span class="site-footer__credit" dir="ltr">created by <a href="https://itaycode.com" rel="noopener" target="_blank">com-mando</a></span></p>
		</nav>
	</div>
</footer>

<?php wp_footer(); ?>
</body>
</html>
