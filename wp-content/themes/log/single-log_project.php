<?php
/**
 * Project page (spec v6 §10). One template; blocks without content don't render, headings included.
 * Who gets here is decided in log-core (projects.php): every public project. A project without a story yet
 * still reads as a page: the hero, its numbers, the plan lit on its city, and the details. The page is night, like the list it
 * comes from (LOG, 24.12.2026).
 */
get_header();
while ( have_posts() ) : the_post();
	$pid   = get_the_ID();
	$stage = log_project_stage( $pid );
	$story = [
		'האתגר'                         => log_field( 'challenge', $pid ),
		'העבודה של לוג והניהול המקצועי' => log_field( 'process', $pid ),
		'ההתקדמות והתוצאות'             => log_field( 'solution', $pid ),
		'השלב הבא'                      => $stage['completed'] ? null : log_field( 'next_step', $pid ),
	];
	$years   = log_project_years( $pid );
	$numbers = array_filter( [
		'יחידות דיור'  => log_field( 'units', $pid ),
		'מ"ר'          => log_field( 'sqm_employment', $pid ),
		'דונם'         => log_field( 'dunam', $pid ),
		'שנים בתהליך'  => $years,
	] );
	$auth  = log_first_term( $pid, 'log_authority' );
	$city  = log_field( 'is_national', $pid ) ? 'פריסה ארצית' : log_field( 'city', $pid );
	// The numbers row above already says how much; the details say who, where and which plan, each once.
	$facts = array_filter( [
		'לקוח'        => ( $c = log_field( 'client', $pid ) ) ? get_the_title( $c ) : null,
		'רשות'        => $auth?->name,
		'מיקום'       => $city === $auth?->name ? null : $city,
		'מספר תכנית'  => log_field( 'plan_number', $pid ),
	] );
	?>
	<article class="project" data-project="<?php echo esc_attr( rawurldecode( get_post_field( 'post_name', $pid ) ) ); ?>">
		<?php
		get_template_part( 'template-parts/opener', null, [
			'class'  => 'opener--tall project__hero',
			'n'      => '', // a place stands behind the sheet here: nothing is drawn over it
			'title'  => log_name( get_the_title() ),
			'media'  => static function () use ( $pid ) {
				if ( $video = log_field( 'video', $pid ) ) : ?>
					<video class="project__media" src="<?php echo esc_url( $video['url'] ); ?>" muted loop playsinline preload="metadata" poster="<?php echo esc_url( get_the_post_thumbnail_url( $pid, 'log-wide' ) ); ?>" aria-hidden="true"></video>
					<button type="button" class="project__pause" aria-pressed="false">עצירת הסרטון</button>
				<?php elseif ( has_post_thumbnail() ) :
					the_post_thumbnail( 'log-wide', [ 'class' => 'project__media', 'fetchpriority' => 'high', 'sizes' => '100vw' ] );
				else : // no photo of its own yet: the same city its tile shows
					echo log_project_standin_img( $pid, [ 'class' => 'project__media', 'fetchpriority' => 'high', 'sizes' => '(max-width: 760px) 250vw, 100vw' ] ); // phpcs:ignore WordPress.Security.EscapeOutput -- escaped in log_project_standin_img()
				endif;
			},
			'kicker' => static function () {
				?><a class="back-link back-link--light" href="<?php echo esc_url( get_post_type_archive_link( 'log_project' ) ); ?>" data-back data-back-home="חזרה למפה">חזרה לפרויקטים</a><?php
			},
			'body'   => static function () use ( $pid ) {
				printf( '<p class="project__meta">%s</p>', log_project_meta_line( $pid ) ); // phpcs:ignore WordPress.Security.EscapeOutput -- escaped in log_project_meta_line()
				echo log_field( 'video', $pid ) ? '' : log_standin_note( [ $pid ] ); // phpcs:ignore WordPress.Security.EscapeOutput -- escaped in log_standin_note()
			},
			// Where the project stands is what this page counts: the four stages, filled as far as it has come.
			'side'   => static function () use ( $stage ) {
				echo log_stage_row( $stage, 'project__stage' ); // phpcs:ignore WordPress.Security.EscapeOutput -- escaped in log_stage_row()
			},
		] );
		?>

		<?php if ( $numbers ) : ?>
			<div class="container">
				<dl class="project__numbers">
					<?php foreach ( $numbers as $label => $n ) : ?>
						<div><dd><?php echo log_number( $n ); ?></dd><dt><?php echo esc_html( $label ); ?></dt></div>
					<?php endforeach; ?>
				</dl>
			</div>
		<?php endif; ?>

		<?php
		// The plan on its city, lit the way the big map lights it (src/hero/project-map.js). Edge to edge, with no frame: the
		// map comes up out of the page's own night.
		if ( ! log_field( 'is_national', $pid ) && log_field( 'lat', $pid ) && log_field( 'lng', $pid ) ) :
			$boundary = json_decode( (string) log_field( 'boundary', $pid, '' ), true );
			?>
			<div class="plan-on">
			<a class="plan" href="<?php echo esc_url( log_project_map_url( $pid ) ); ?>" aria-label="לראות במפה הגדולה: מיקום הפרויקט">
				<span class="plan__stage" aria-hidden="true"></span>
				<span class="plan__sign hero-pin is-open" aria-hidden="true" hidden></span>
				<span class="plan__cta">לראות במפה הגדולה</span>
				<script type="application/json"><?php echo wp_json_encode( [ 'lng' => (float) log_field( 'lng', $pid ), 'lat' => (float) log_field( 'lat', $pid ), 'boundary' => isset( $boundary['type'], $boundary['coordinates'] ) ? $boundary : null, 'stage' => $stage['completed'] ? 4 : $stage['number'], 'open' => 'open-spaces' === log_first_term_slug( $pid, 'log_domain' ) ], JSON_HEX_TAG ); ?></script>
			</a>
			<?php get_template_part( 'template-parts/map-credit' ); ?>
			</div>
		<?php endif; ?>

		<?php
		// A short story (under ~120 words, no milestones or gallery) would leave a column of air beside the
		// details: the sheet then sets the details as a wide legend under the story.
		$story_words = str_word_count( wp_strip_all_tags( implode( ' ', array_filter( $story ) ) . ' ' . get_the_content() ), 0, 'אבגדהוזחטיכךלמםנןסעפףצץקרשת' );
		$short       = $story_words < 120 && ! log_field( 'milestones', $pid ) && ! log_field( 'gallery', $pid ) && ! log_field( 'quote', $pid );
		?>
		<div class="container project__layout<?php echo $short ? ' project__layout--short' : ''; ?>">
			<div class="project__story">
				<?php if ( $quote = log_field( 'quote', $pid ) ) : ?>
					<?php // The words large in Rubik Light, with no quotation marks of the font; whose they are under a hair. ?>
					<blockquote class="pull-quote">
						<p><?php echo esc_html( (string) preg_replace( '/^[\s"\'\x{05F3}\x{05F4}\x{201C}\x{201D}\x{201E}]+|[\s"\'\x{05F3}\x{05F4}\x{201C}\x{201D}\x{201E}]+$/u', '', $quote ) ); ?></p>
						<?php if ( $by = log_field( 'quote_by', $pid ) ) : ?><footer><cite><?php echo esc_html( $by ); ?></cite></footer><?php endif; ?>
					</blockquote>
				<?php endif; ?>

				<?php foreach ( $story as $heading => $text ) : if ( ! $text ) { continue; } ?>
					<section class="story-block">
						<h2><?php echo esc_html( $heading ); ?></h2>
						<?php echo wpautop( esc_html( $text ) ); ?>
					</section>
				<?php endforeach; ?>

				<?php if ( get_the_content() ) : ?><div class="prose"><?php the_content(); ?></div><?php endif; ?>

				<?php if ( $ms = log_field( 'milestones', $pid ) ) : ?>
					<section class="milestones">
						<h2>אבני דרך</h2>
						<?php
						// Where the project is: the last milestone that has happened. The book's axis (chapter 12): one tick per
						// milestone, the dot only there, and the line dashed on to what is still a plan.
						$now = -1;
						foreach ( $ms as $i => $m ) {
							if ( empty( $m['pending'] ) ) {
								$now = $i;
							}
						}
						?>
						<ol class="timeline">
							<?php foreach ( $ms as $i => $m ) : ?>
								<li class="<?php echo esc_attr( ! empty( $m['pending'] ) ? 'is-pending' : ( $i === $now ? 'is-now' : 'is-done' ) ); ?>"<?php echo $i === $now ? ' aria-current="step"' : ''; ?>><span class="timeline__year"><?php echo esc_html( $m['year'] ); ?></span> <?php echo esc_html( $m['event'] ); ?><?php if ( ! empty( $m['pending'] ) ) : ?> <span class="timeline__later">בהמשך</span><?php endif; ?></li>
							<?php endforeach; ?>
						</ol>
					</section>
				<?php endif; ?>

				<?php if ( $gallery = log_field( 'gallery', $pid ) ) : ?>
					<section class="gallery">
						<h2>תמונות ותרשימים</h2>
						<div class="gallery__grid">
							<?php foreach ( $gallery as $img ) : ?>
								<figure><?php echo log_gallery_img( $img, '(max-width: 560px) 92vw, 400px', [ 'data-full' => $img['sizes']['log-wide'] ?? $img['url'] ] ); /* phpcs:ignore WordPress.Security.EscapeOutput -- escaped in log_gallery_img() */ ?><?php if ( $img['caption'] ) : ?><figcaption><?php echo esc_html( $img['caption'] ); ?></figcaption><?php endif; ?></figure>
							<?php endforeach; ?>
						</div>
					</section>
				<?php endif; ?>
			</div>

			<aside class="project__facts">
				<dl class="facts">
					<?php foreach ( $facts as $k => $v ) : ?>
						<div><dt><?php echo esc_html( $k ); ?></dt><dd><?php
							if ( $k === 'מספר תכנית' && ( $url = log_field( 'plan_url', $pid ) ) ) {
								printf( '<a href="%s" rel="noopener" target="_blank">%s</a>', esc_url( $url ), esc_html( $v ) );
							} else {
								echo esc_html( $v );
							} ?></dd></div>
					<?php endforeach; ?>
				</dl>
				<?php if ( $partners = log_field( 'partners', $pid ) ) : ?>
					<h3>שותפים</h3>
					<ul class="partners"><?php foreach ( $partners as $p ) : ?><li><?php echo esc_html( $p['name'] ); ?><?php if ( $p['role'] ) : ?> <span>· <?php echo esc_html( $p['role'] ); ?></span><?php endif; ?></li><?php endforeach; ?></ul>
				<?php endif; ?>
				<button type="button" class="btn btn--ghost" data-copy-link>העתקת קישור לפרויקט</button>
			</aside>
		</div>

		<?php
		// Up to three more public projects from the same domain.
		$domain  = log_first_term_slug( $pid, 'log_domain' );
		$related = $domain ? log_approved_projects_query( [
			'post__not_in' => [ $pid ],
			'tax_query'    => [ [ 'taxonomy' => 'log_domain', 'field' => 'slug', 'terms' => $domain ] ],
		] ) : null;
		if ( $related ) {
			$related->posts      = array_slice( array_values( array_filter( $related->posts, static fn( $p ) => log_project_has_page( $p->ID ) ) ), 0, 3 );
			$related->post_count = count( $related->posts );
		}
		if ( $related && $related->have_posts() ) : ?>
			<section class="section section--more section--wide">
				<div class="container">
					<h2 class="section__title"><?php echo log_title( 'פרויקטים נוספים' ); ?></h2>
					<?php // When this project's opening already carries the line, it isn't said twice. ?>
					<?php echo has_post_thumbnail( $pid ) ? log_standin_note( wp_list_pluck( $related->posts, 'ID' ) ) : ''; // phpcs:ignore WordPress.Security.EscapeOutput -- escaped in log_standin_note() ?>
					<div class="grid grid--projects">
						<?php while ( $related->have_posts() ) : $related->the_post(); get_template_part( 'template-parts/card-project' ); endwhile; wp_reset_postdata(); ?>
					</div>
					<a class="btn" href="<?php echo esc_url( get_post_type_archive_link( 'log_project' ) ); ?>">לכל הפרויקטים</a>
				</div>
			</section>
		<?php endif; ?>

		<section class="section section--cta">
			<div class="container">
				<h2 class="section__title"><?php echo log_title( 'רוצים פרויקט דומה?' ); ?></h2>
				<a class="btn btn--primary" href="<?php echo esc_url( home_url( '/contact/?topic=business&project=' . get_post_field( 'post_name', $pid ) ) ); ?>">בואו נדבר</a>
			</div>
		</section>
	</article>
	<?php
endwhile;
get_footer();
