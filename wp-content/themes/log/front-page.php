<?php
/**
 * Home (spec v6 §7). Blocks in order: projects map, who we are, how we work (these three are the drive),
 * practice areas, the control company, clients and partners. The twin buttons hang in the header (bottom bar on phones).
 * Every text is an ACF field with fallback copy until LOG's texts file arrives.
 * The 3D map mounts into .hero-stage and is loaded lazily by main.js, never on other pages.
 */
get_header();
$stats   = log_site_stats();
$process = log_rows( 'process', [
	[ 'name' => 'איתור והיתכנות', 'text' => 'איפה יש פוטנציאל, ומה צריך כדי לממש אותו.' ],
	[ 'name' => 'תכנון וקידום סטטוטורי', 'text' => 'מהרעיון ועד תכנית שאפשר להפקיד.' ],
	[ 'name' => 'ליווי ואישור', 'text' => 'מוסדות תכנון, התנגדויות, מתן תוקף.' ],
	[ 'name' => 'בקרה ומעקב', 'text' => 'מה קורה בשטח אחרי האישור, ומה צריך לתקן.' ],
] );
$projects_url = get_post_type_archive_link( 'log_project' );
// Practice areas: one card per domain with published projects, counted live.
$domain_counts = [];
foreach ( log_public_projects() as $p ) {
	foreach ( wp_get_post_terms( $p->ID, 'log_domain', [ 'fields' => 'slugs' ] ) as $slug ) {
		$domain_counts[ $slug ] = ( $domain_counts[ $slug ] ?? 0 ) + 1;
	}
}
$domains = array_filter( log_ordered_terms( 'log_domain' ), static fn( $t ) => ! empty( $domain_counts[ $t->slug ] ) );
$has_domains = (bool) $domains;
?>
<?php
// The drive: the map stays pinned behind the first chapter and the scroll moves its camera (src/home/drive.js).
// Without WebGL, or with reduced motion, the chapters are ordinary sections under the map.
?>
<?php
// The opening: an aerial roundabout that becomes the logo's O (inc/roundabout.php). It shows once per visit,
// with motion allowed; otherwise it stays hidden markup.
echo log_roundabout( 'home' ); // phpcs:ignore WordPress.Security.EscapeOutput -- built in log_roundabout()
?>
<div class="drive" id="drive">
<section class="hero" id="hero" data-section="map" aria-labelledby="hero-title">
	<?php
	// The opening screen is the map and nothing else (LOG, 23.12.2026). The page's headline stays for search engines and
	// screen readers, and comes on screen only where there is no map to show (hero.css, .no-webgl).
	?>
	<div class="hero-lead">
		<h1 class="hero__title" id="hero-title"><?php echo log_title( log_text( 'hero_title', 'מובילים את התכנון וההתחדשות העירונית בישראל' ), true ); // phpcs:ignore WordPress.Security.EscapeOutput -- escaped in log_title() ?></h1>
		<p class="hero__lede"><?php echo esc_html( log_text( 'hero_lede', 'תכנון עירוני בכל קנה מידה: מתכניות מפורטות ועד תכניות מתאר, כוללניות ואסטרטגיות.' ) ); ?></p>
	</div>

	<?php
	// Three groups on the map's own side. A press leaves only that group on the map; a second press brings all of them back.
	get_template_part( 'template-parts/map', null, [
		'areas' => log_map_areas(),
		'next'  => '<a class="hero-next" href="#who"><span>' . esc_html( log_text( 'hero_next', 'על לוג' ) ) . '</span><i aria-hidden="true"></i></a>',
	] );
	?>
	<div class="hero-drawer" id="hero-drawer" data-projects="<?php echo esc_url( $projects_url ); ?>" hidden></div>
</section>

<?php
// Chapter 1 of the drive, set like a chapter opener in the brand book: the motto stands heavy on one thin line that
// crosses the window. It is grey from the start side and turns orange at the dot, over LOG's figures; under the line a
// hair parts the text from them. Nothing is drawn over the country above the line.
// $chapters: how many numbered chapters the drive has (the practice areas only when there are any).
$chapters = 3 + ( $has_domains ? 1 : 0 );
// The number says where you are on its own: no circle beside it (the CEO: a circle only where it marks something).
$chapter  = static fn( int $n ) => sprintf(
	'<p class="chapter-n" aria-hidden="true"><span><b>%02d</b> / %02d</span></p>',
	$n,
	$chapters
);
?>
<section class="section section--who section--night drive-country" id="who" data-section="who" aria-labelledby="who-title">
	<div class="drive-country__inner container">
		<div class="sheet-top">
			<h2 class="section__title" id="who-title"><?php echo log_title( log_text( 'who_title', 'מתכננים. מחברים. מובילים.' ), true ); ?></h2>
		</div>
		<div class="sheet-band">
			<span class="sheet-cross" aria-hidden="true"><i class="sheet-cross__h"></i><i class="sheet-cross__v"></i><i class="sheet-cross__dot"></i></span>
			<div class="who__text">
				<?php echo $chapter( 1 ); // phpcs:ignore WordPress.Security.EscapeOutput ?>
				<div class="section__prose">
					<?php echo wpautop( esc_html( log_text( 'who_text', "לוג מנהלת ומקדמת תהליכי תכנון עירוני בכל קנה מידה, מהמתחם ועד תכניות ארציות.\n\nאנחנו עובדים עם רשויות, משרדי ממשלה ויזמים, ומחברים בין התכנון, מוסדות התכנון והשטח.\n\nלצד ניהול הפרויקטים, לוג משמשת חברת הבקרה של הרשות הממשלתית להתחדשות עירונית." ) ) ); ?>
				</div>
				<ul class="link-row">
					<li><a href="<?php echo esc_url( home_url( '/about/#expertise' ) ); ?>"><?php echo esc_html( log_text( 'who_link_expertise', 'המומחיות שלנו' ) ); ?></a></li>
					<li><a href="<?php echo esc_url( home_url( '/about/' ) ); ?>"><?php echo esc_html( log_text( 'who_link_about', 'אודות' ) ); ?></a></li>
					<li><a href="<?php echo esc_url( $projects_url ); ?>"><?php echo esc_html( log_text( 'who_link_projects', 'הפרויקטים' ) ); ?></a></li>
				</ul>
			</div>
			<dl class="drive-figures">
				<?php foreach ( [ 'projects' => log_text( 'figure_projects', 'פרויקטים' ), 'units' => log_text( 'figure_units', 'יחידות דיור' ) ] as $key => $label ) : if ( empty( $stats[ $key ] ) ) { continue; } ?>
					<div><dt><?php echo esc_html( $label ); ?></dt><dd data-count="<?php echo (int) $stats[ $key ]; ?>"><?php echo log_number( $stats[ $key ] ); ?></dd></div>
				<?php endforeach; ?>
			</dl>
		</div>
	</div>
</section>

<?php
// Chapter 2, the build: the camera dives into one real plan and LOG's four steps happen on it (drive.js).
// The plan is the editor's choice, or drive.js picks the one with the most housing units on up to 3 km².
$drive_project = (int) log_field( 'drive_project' );
?>
<section class="section section--process drive-build" data-section="process" aria-labelledby="process-title"<?php echo $drive_project ? ' data-project="' . $drive_project . '"' : ''; ?>>
	<div class="drive-build__inner container">
		<div class="build-head">
			<?php echo $chapter( 2 ); // phpcs:ignore WordPress.Security.EscapeOutput ?>
			<h2 class="section__title" id="process-title"><?php echo log_title( log_text( 'process_title', 'איך אנחנו עובדים' ), true ); ?></h2>
			<p class="build-project" hidden></p>
		</div>
		<ol class="process">
			<?php foreach ( array_slice( $process, 0, 4 ) as $i => $step ) : ?>
				<li><?php echo log_stage_ring( $i + 1 ); ?><h3><?php echo esc_html( $step['name'] ); ?></h3><?php if ( ! empty( $step['text'] ) ) : ?><p><?php echo esc_html( $step['text'] ); ?></p><?php endif; ?></li>
			<?php endforeach; ?>
		</ol>
		<p class="section__lede"><?php echo esc_html( log_text( 'process_tagline', 'נתונים, GIS, כלי עבודה ושיתוף בין אנשי מקצוע הם חלק מהעבודה, לא תוספת לה.' ) ); ?></p>
	</div>
</section>
</div>

<?php
// The street (src/home/street.js): a walk along a real city street, filmed (assets/video/SOURCES.md), with a practice area's
// sign at every corner and an index of all of them in the corner of the window (built by street.js from this list); then the
// last sign opens into the control company: its place, its legend and its three roles. Without motion both are ordinary
// sections; the film is decoration only and is fetched when the street comes near.
$film = static fn( string $file ): string => esc_url( LOG_THEME_URI . "/assets/video/street-walk-$file?v=" . filemtime( LOG_THEME_DIR . "/assets/video/street-walk-$file" ) );
?>
<div class="street" id="street">
<div class="street__scene" aria-hidden="true"><video muted loop playsinline preload="none" disablepictureinpicture disableremoteplayback tabindex="-1" data-wide="<?php echo $film( '1920.mp4' ); ?>" data-wide-poster="<?php echo $film( '1920.jpg' ); ?>" data-tall="<?php echo $film( '810.mp4' ); ?>" data-tall-poster="<?php echo $film( '810.jpg' ); ?>"></video><picture><source media="(max-aspect-ratio: 4/5)" srcset="<?php echo $film( '810.jpg' ); ?>" width="810" height="1440"><img src="<?php echo $film( '1920.jpg' ); ?>" width="1920" height="1080" alt="" loading="lazy" decoding="async"></picture></div>
<button type="button" class="vbg__toggle street__toggle" aria-pressed="false" hidden><span class="screen-reader-text">עצירת התנועה ברחוב</span></button>
<?php
if ( $domains ) : ?>
	<section class="section section--domains street__areas" data-section="domains" aria-labelledby="domains-title">
		<div class="container street__inner">
			<?php echo $chapter( 3 ); // phpcs:ignore WordPress.Security.EscapeOutput ?>
			<h2 class="section__title" id="domains-title"><?php echo log_title( log_text( 'domains_title', 'תחומי פעילות' ), true ); ?></h2>
			<ul class="domains">
				<?php foreach ( $domains as $d ) : ?>
					<li class="domain" data-area="<?php echo esc_attr( $d->slug ); ?>" data-count="<?php echo (int) $domain_counts[ $d->slug ]; ?>">
						<a class="domain__link" href="<?php echo esc_url( add_query_arg( 'domain', $d->slug, $projects_url ) ); ?>">
							<h3 class="domain__name"><?php echo esc_html( $d->name ); ?></h3>
							<?php if ( $line = log_field( 'sentence', 'term_' . $d->term_id ) ) : ?><p class="domain__line"><?php echo esc_html( $line ); ?></p><?php endif; ?>
							<p class="domain__count"><?php echo $domain_counts[ $d->slug ] === 1 ? 'פרויקט אחד' : esc_html( sprintf( '%s פרויקטים', number_format_i18n( $domain_counts[ $d->slug ] ) ) ); ?></p>
						</a>
					</li>
				<?php endforeach; ?>
			</ul>
		</div>
	</section>
<?php endif; ?>

<?php
// The square opens onto a place: LOG's own aerial photograph of a roundabout at night, greyed under one even night
// layer (the book: a place that carries text). The grey copy is used when it was uploaded; without the photograph
// the world is plain night. Over it: the legend, and the control company's three roles on one thin line.
$grey  = log_bk_photo_url( 'aerial-night-g.jpg' );
$place = $grey ?: log_bk_photo_url( 'aerial-night.jpg' );
$small = log_bk_photo_url( $grey ? 'aerial-night-s-g.jpg' : 'aerial-night-s.jpg' );
$roles = log_control_roles();
?>
<section class="section section--control square" data-section="control" aria-labelledby="control-title">
	<div class="container square__inner">
		<p class="square-sign" aria-hidden="true"><span class="square-sign__name"><?php echo esc_html( log_text( 'control_title', 'חברת הבקרה' ) ); ?></span><?php echo log_ring_glyph(); // phpcs:ignore WordPress.Security.EscapeOutput ?></p>
		<div class="square-world">
			<?php if ( $place ) : ?>
				<figure class="square-world__place<?php echo $grey ? '' : ' square-world__place--colour'; ?>" aria-hidden="true"><img src="<?php echo esc_url( $place ); ?>"<?php echo $small ? sprintf( ' srcset="%s 900w, %s 2200w" sizes="100vw"', esc_url( $small ), esc_url( $place ) ) : ''; ?> alt="" width="2200" height="1238" loading="lazy" decoding="async"></figure>
			<?php endif; ?>
			<div class="square-world__body">
				<div class="square-world__lead">
				<?php echo $chapter( $chapters ); // phpcs:ignore WordPress.Security.EscapeOutput ?>
				<h2 class="section__title" id="control-title"><?php echo log_title( log_text( 'control_title', 'חברת הבקרה' ), true ); ?></h2>
				<div class="square-world__say">
					<p class="section__lede"><?php echo esc_html( log_text( 'control_text', 'לוג משמשת חברת הבקרה של הרשות הממשלתית להתחדשות עירונית: מעקב וניתוח ארצי, התרת חסמים, וחיבור בין השטח לממשל.' ) ); ?></p>
					<a class="btn btn--primary" href="<?php echo esc_url( home_url( '/control/' ) ); ?>"><?php echo esc_html( log_text( 'control_cta', 'לעמוד חברת הבקרה' ) ); ?><i class="arrow" aria-hidden="true"></i></a>
				</div>
				</div>
				<?php if ( $roles ) : ?>
					<ol class="square-roles">
						<?php foreach ( $roles as $i => $r ) : ?>
							<li style="--i: <?php echo (int) $i; ?>"><?php echo log_stage_ring( $i + 1 ); ?><h3><?php echo esc_html( $r['name'] ?? '' ); ?></h3><?php if ( ! empty( $r['text'] ) ) : ?><p><?php echo esc_html( $r['text'] ); ?></p><?php endif; ?></li>
						<?php endforeach; ?>
					</ol>
				<?php endif; ?>
			</div>
		</div>
	</div>
</section>
</div>

<?php if ( log_has_clients() || log_show_empty() ) : ?>
<section class="section section--clients section--night" data-section="clients" aria-labelledby="clients-title">
	<div class="container">
		<h2 class="section__title" id="clients-title"><?php echo esc_html( log_text( 'clients_title', 'לקוחות ושותפים' ) ); ?></h2>
		<?php get_template_part( 'template-parts/clients', null, [ 'night' => true ] ); ?>
	</div>
</section>
<?php endif; ?>
<?php get_footer();
