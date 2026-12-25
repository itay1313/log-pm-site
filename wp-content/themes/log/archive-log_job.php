<?php
/**
 * /careers (spec v6 §14). Blocks: opening with two buttons, how it looks (photos; videos play only on
 * click, with captions), the people, the hiring path, values in practice, open jobs (#jobs).
 * Applying happens only from a job page; there is no form here.
 * Texts live on "הגדרות לוג → טקסטים"; values come from the about page so they're written once.
 */
get_header();
$path = log_rows( 'careers_path', [
	[ 'name' => 'קורות חיים', 'text' => 'שולחים מתוך עמוד המשרה.' ],
	[ 'name' => 'שיחת היכרות', 'text' => 'שיחה קצרה עם מי שמגייס לצוות.' ],
	[ 'name' => 'משימת בית וראיון מקצועי', 'text' => 'משימה קצרה מהעבודה עצמה, ושיחה עליה.' ],
	[ 'name' => 'ברוכים הבאים', 'text' => 'חפיפה מסודרת ואדם שמלווה אתכם בהתחלה.' ],
], 'option' );
$gallery = log_field( 'careers_gallery', 'option' );
if ( ! is_array( $gallery ) || ! $gallery ) {
	$gallery = log_standins( 'careers' ); // stock, until the settings page gets LOG's own pictures
}
$videos  = array_filter( (array) log_field( 'careers_videos', 'option' ), static fn( $v ) => ! empty( $v['video']['url'] ) );
$image   = log_field( 'careers_image', 'option' );

$about  = get_page_by_path( 'about' );
$values = $about ? (array) log_field( 'values', $about->ID ) : [];

$jobs = new WP_Query( [
	'post_type'      => 'log_job',
	'posts_per_page' => -1,
	'meta_key'       => 'is_open',
	'meta_value'     => '1',
	// Jobs posted together share a date; ID keeps them in the order they were added, on any database.
	'orderby'        => [ 'date' => 'DESC', 'ID' => 'DESC' ],
	'no_found_rows'  => true,
] );
?>
<section class="careers-hero opener-hang">
	<?php
	get_template_part( 'template-parts/opener', null, [
		'tag'   => 'div',
		'title' => log_title( log_text( 'careers_title', 'בואו לעשות שינוי. בקריירה שלכם ובתכנון פני המדינה.', 'option' ), true ),
		'media' => static function () {
			get_template_part( 'template-parts/video-bg', null, [ 'name' => 'careers-build' ] );
		},
		'body'  => static function () {
			?>
			<p class="opener__lede"><?php echo esc_html( log_text( 'careers_lede', 'בלוג תעבדו לצד מיטב אנשי המקצוע, תקבלו אחריות אמיתית על תהליכים מהותיים ותהיו חלק מארגון שמאמין בצמיחה מקצועית ואישית.', 'option' ) ); ?></p>
			<div class="cta-row">
				<a class="btn btn--primary" href="#jobs"><?php echo esc_html( log_text( 'careers_btn_jobs', 'למשרות הפתוחות', 'option' ) ); ?></a>
				<a class="btn" href="#path"><?php echo esc_html( log_text( 'careers_btn_path', 'איך מתקבלים', 'option' ) ); ?></a>
			</div>
			<?php
		},
		'side'  => $jobs->post_count ? static function () use ( $jobs ) {
			printf( '<p class="opener__figure"><b>%s</b><span>%s</span></p>', esc_html( number_format_i18n( $jobs->post_count ) ), $jobs->post_count === 1 ? 'משרה פתוחה' : 'משרות פתוחות' );
		} : null,
	] );
	?>
	<figure class="opener-hang__media careers-hero__media">
		<?php if ( is_array( $image ) && ! empty( $image['url'] ) ) : ?>
			<?php $srcset = empty( $image['ID'] ) ? '' : (string) wp_get_attachment_image_srcset( (int) $image['ID'], 'log-wide' ); ?>
			<img src="<?php echo esc_url( $image['sizes']['log-wide'] ?? $image['url'] ); ?>"<?php if ( $srcset ) : ?> srcset="<?php echo esc_attr( $srcset ); ?>" sizes="92vw"<?php endif; ?> alt="<?php echo esc_attr( $image['alt'] ?? '' ); ?>" fetchpriority="high" decoding="async">
		<?php else : // stock, until the settings page gets a picture; LOG's own team photograph opens the About page ?>
			<?php echo log_team_standin(); // phpcs:ignore WordPress.Security.EscapeOutput ?>
		<?php endif; ?>
	</figure>
</section>

<?php if ( ( is_array( $gallery ) && $gallery ) || $videos || log_show_empty() ) : ?>
<section class="section section--wide" data-section="culture">
	<div class="container">
		<h2 class="section__title"><?php echo log_title( log_text( 'careers_culture_title', 'איך זה נראה', 'option' ) ); ?></h2>
		<?php if ( is_array( $gallery ) && $gallery ) : ?>
			<div class="gallery__grid">
				<?php foreach ( array_values( $gallery ) as $i => $img ) : ?><figure><?php echo log_gallery_img( $img, $i ? '(max-width: 560px) 46vw, 400px' : '(max-width: 560px) 92vw, 400px' ); /* phpcs:ignore WordPress.Security.EscapeOutput -- escaped in log_gallery_img() */ ?></figure><?php endforeach; ?>
			</div>
		<?php endif; ?>
		<?php if ( $videos ) : ?>
			<div class="careers-videos">
				<?php foreach ( $videos as $v ) : ?>
					<figure class="careers-video">
						<video controls preload="none" playsinline<?php echo ! empty( $v['poster']['url'] ) ? ' poster="' . esc_url( $v['poster']['url'] ) . '"' : ''; ?>>
							<source src="<?php echo esc_url( $v['video']['url'] ); ?>" type="<?php echo esc_attr( $v['video']['mime_type'] ?? 'video/mp4' ); ?>">
							<?php if ( ! empty( $v['captions']['url'] ) ) : ?><track kind="captions" srclang="he" label="עברית" src="<?php echo esc_url( $v['captions']['url'] ); ?>" default><?php endif; ?>
						</video>
						<?php if ( ! empty( $v['title'] ) ) : ?><figcaption><?php echo esc_html( $v['title'] ); ?></figcaption><?php endif; ?>
					</figure>
				<?php endforeach; ?>
			</div>
		<?php endif; ?>
		<?php if ( ! $gallery && ! $videos && log_show_empty() ) : ?><p class="placeholder">תמונות וסרטונים של העובדים, המשרדים והאווירה.</p><?php endif; ?>
	</div>
</section>
<?php endif; ?>

<section class="section" data-section="people">
	<div class="container">
		<h2 class="section__title"><?php echo log_title( log_text( 'careers_people_title', 'האנשים', 'option' ) ); ?></h2>
		<p class="section__lede"><?php echo esc_html( log_text( 'careers_people_text', 'אדריכלים, מתכננים, כלכלנים ואנשי נתונים, באותו צוות ועל אותן תכניות.', 'option' ) ); ?></p>
		<a class="link-more" href="<?php echo esc_url( home_url( '/about/#team' ) ); ?>"><?php echo esc_html( log_text( 'careers_people_link', 'להכיר את הצוות', 'option' ) ); ?></a>
	</div>
</section>

<section class="section section--wide" data-section="path" id="path">
	<div class="container">
		<h2 class="section__title"><?php echo log_title( log_text( 'careers_path_title', 'מסלול הגיוס', 'option' ) ); ?></h2>
		<ol class="process">
			<?php foreach ( array_slice( $path, 0, 4 ) as $i => $step ) : ?>
				<li><?php echo log_stage_ring( $i + 1 ); ?><h3><?php echo esc_html( $step['name'] ?? '' ); ?></h3><?php if ( ! empty( $step['text'] ) ) : ?><p><?php echo esc_html( $step['text'] ); ?></p><?php endif; ?></li>
			<?php endforeach; ?>
		</ol>
	</div>
</section>

<?php if ( $values ) : ?>
	<section class="section" data-section="values">
		<div class="container">
			<h2 class="section__title"><?php echo log_title( log_text( 'careers_values_title', 'הערכים בפועל', 'option' ) ); ?></h2>
			<ul class="values">
				<?php foreach ( array_slice( $values, 0, 4 ) as $v ) : if ( empty( $v['name'] ) ) { continue; } ?>
					<li class="values__item"><h3><?php echo esc_html( $v['name'] ); ?></h3><?php if ( ! empty( $v['practice_1'] ) ) : ?><p><?php echo esc_html( $v['practice_1'] ); ?></p><?php endif; ?></li>
				<?php endforeach; ?>
			</ul>
			<a class="link-more" href="<?php echo esc_url( home_url( '/about/#values' ) ); ?>"><?php echo esc_html( log_text( 'careers_values_link', 'הערכים שלנו', 'option' ) ); ?></a>
		</div>
	</section>
<?php endif; ?>

<section class="section" data-section="jobs" id="jobs">
	<div class="container">
		<h2 class="section__title"><?php echo log_title( log_text( 'careers_jobs_title', 'משרות פתוחות', 'option' ) ); ?></h2>
		<?php if ( $jobs->have_posts() ) : ?>
			<?php get_template_part( 'template-parts/jobs-list', null, [ 'query' => $jobs ] ); ?>
		<?php else : ?>
			<p><?php echo esc_html( log_text( 'careers_empty', 'אין כרגע משרות פתוחות. משרות חדשות מתפרסמות גם ברשתות.', 'option' ) ); ?></p>
			<?php get_template_part( 'template-parts/social' ); ?>
		<?php endif; ?>
	</div>
</section>
<?php get_footer();
