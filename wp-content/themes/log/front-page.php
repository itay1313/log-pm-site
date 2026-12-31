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
// The rows count what the visitor finds behind them.
$areas = [];
foreach ( log_ordered_terms( 'log_domain' ) as $t ) {
	if ( ! empty( $domain_counts[ $t->slug ] ) ) {
		$areas[] = [ 'key' => $t->slug, 'name' => $t->name, 'line' => log_field( 'sentence', 'term_' . $t->term_id ), 'count' => $domain_counts[ $t->slug ], 'param' => 'domain' ];
	}
}
// The strategic plans are a group on the map by their plan type, whether or not the editor filed them under an area
// (log_project_map_area()). With no area of their own they still have their row, and it counts what the map's button shows.
$strategic = array_filter( log_public_projects(), static fn( $p ) => 'strategic' === log_project_map_area( $p->ID, log_first_term( $p->ID, 'log_domain' ) ) );
if ( $strategic && ! array_filter( $strategic, static fn( $p ) => (bool) log_first_term( $p->ID, 'log_domain' ) ) ) {
	$areas[] = [ 'key' => 'strategic', 'name' => log_map_areas()['strategic'], 'line' => '', 'count' => count( $strategic ), 'param' => 'area' ];
}
// From the nearest to the farthest: plots, then a town, then the country (src/home/areas.js climbs in this order).
$scale = [ 'master-plans' => 1, 'national-plans' => 2, 'strategic' => 3 ];
usort( $areas, static fn( $a, $b ) => ( $scale[ $a['key'] ] ?? 0 ) <=> ( $scale[ $b['key'] ] ?? 0 ) );
?>
<?php
// The drive: the map stays pinned behind the first chapter and the scroll moves its camera (src/home/drive.js).
// Without WebGL, or with reduced motion, the chapters are ordinary sections under the map.
?>
<div class="drive" id="drive">
<section class="hero" id="hero" data-section="map" aria-labelledby="hero-title">
	<?php
	// The opening screen is the map and nothing else (LOG, 23.12.2026). The page's headline stays for search engines and
	// screen readers, and comes on screen only where there is no map to show (hero.css, .no-webgl).
	?>
	<div class="hero-lead">
		<h1 class="hero__title" id="hero-title"><?php echo log_title( log_text( 'hero_title', 'מובילים את התכנון וההתחדשות העירונית בישראל' ) ); // phpcs:ignore WordPress.Security.EscapeOutput -- escaped in log_title() ?></h1>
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
// Chapter 1 of the drive, set like LOG's own page: the motto stands heavy on one thin line that crosses the window, and
// under the line stand the text and, in the last third, how many projects there are, in words that can be read. One dot,
// where the line meets the hair between them. Nothing is drawn over the country above the line.
?>
<section class="section section--who section--night drive-country" id="who" data-section="who" aria-labelledby="who-title">
	<div class="drive-country__inner container">
		<div class="sheet-top">
			<h2 class="section__title" id="who-title"><?php echo log_title( log_text( 'who_title', 'מתכננים. מחברים. מובילים.' ) ); ?></h2>
		</div>
		<div class="sheet-band">
			<span class="sheet-cross" aria-hidden="true"><i class="sheet-cross__h"></i><i class="sheet-cross__v"></i><i class="sheet-cross__dot"></i></span>
			<div class="who__text">
				<div class="section__prose">
					<?php echo wpautop( esc_html( log_text( 'who_text', "לוג מנהלת ומקדמת תהליכי תכנון עירוני בכל קנה מידה, מהמתחם ועד תכניות ארציות.\n\nאנחנו עובדים עם רשויות, משרדי ממשלה ויזמים, ומחברים בין התכנון, מוסדות התכנון והשטח.\n\nלצד ניהול הפרויקטים, לוג משמשת חברת הבקרה של הרשות הממשלתית להתחדשות עירונית." ) ) ); ?>
				</div>
				<p class="link-row"><a href="<?php echo esc_url( home_url( '/about/' ) ); ?>"><?php echo esc_html( log_text( 'who_link_about', 'אודות' ) ); ?></a></p>
			</div>
			<?php if ( ! empty( $stats['projects'] ) ) : ?>
				<p class="drive-figure"><b><?php echo log_number( $stats['projects'] ); ?></b> <?php echo esc_html( log_text( 'figure_projects', 'פרויקטים' ) ); ?></p>
			<?php endif; ?>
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
			<h2 class="section__title" id="process-title"><?php echo log_title( log_text( 'process_title', 'איך אנחנו עובדים' ) ); ?></h2>
			<p class="build-project" hidden></p>
		</div>
		<ol class="process">
			<?php foreach ( array_slice( $process, 0, 4 ) as $i => $step ) : ?>
				<li><h3><?php echo esc_html( $step['name'] ); ?></h3><?php if ( ! empty( $step['text'] ) ) : ?><p><?php echo esc_html( $step['text'] ); ?></p><?php endif; ?></li>
			<?php endforeach; ?>
		</ol>
		<p class="section__lede"><?php echo esc_html( log_text( 'process_tagline', 'נתונים, GIS, כלי עבודה ושיתוף בין אנשי מקצוע הם חלק מהעבודה, לא תוספת לה.' ) ); ?></p>
	</div>
</section>
</div>

<?php
// The practice areas (src/home/areas.js, areas.css): the names on the start third, and on the other two one drawing, a town in the
// thin line (inc/planned-city.php). Every area is another scale of it: the scroll takes the camera up from one plot to the
// whole town and to the towns around it. The editor's sentence for an area wins over the short one here.
$lines = [
	'urban-renewal' => 'מתחם אחד, בניין אחרי בניין.',
	'master-plans'  => 'עיר שלמה בקו אחד.',
	'strategic'     => 'כמה ערים במבט אחד.',
];
if ( $areas ) : ?>
<section class="section section--domains areas" data-section="domains" aria-labelledby="domains-title" style="--stops:<?php echo count( $areas ); ?>">
	<div class="areas__stage">
		<div class="areas__city"><?php echo log_planned_city(); // phpcs:ignore WordPress.Security.EscapeOutput -- built in log_planned_city() ?></div>
		<span class="level" aria-hidden="true"><i class="level__h"></i><i class="level__dot"></i></span>
		<div class="container areas__inner">
			<h2 class="section__title" id="domains-title"><?php echo log_title( log_text( 'domains_title', 'תחומי פעילות' ) ); ?></h2>
			<ul class="domains">
				<?php foreach ( $areas as $a ) : ?>
					<li class="domain" data-area="<?php echo esc_attr( $a['key'] ); ?>">
						<a class="domain__link" href="<?php echo esc_url( add_query_arg( $a['param'], $a['key'], $projects_url ) ); ?>">
							<h3 class="domain__name"><?php echo esc_html( $a['name'] ); ?></h3>
							<p class="domain__line"><?php echo esc_html( trim( ( $a['line'] ?: ( $lines[ $a['key'] ] ?? '' ) ) . ' ' . ( 1 === $a['count'] ? 'פרויקט אחד.' : number_format_i18n( $a['count'] ) . ' פרויקטים.' ) ) ); ?></p>
						</a>
					</li>
				<?php endforeach; ?>
			</ul>
		</div>
	</div>
</section>
<?php endif; ?>

<?php
// The plan becomes a city: after the drawings, one real place, in colour. The film stands in a frame the size of a drawing
// and the scroll opens it to the whole window (src/home/film.js, film.css). One sentence, one line, one dot.
?>
<section class="section city" data-section="city" aria-labelledby="city-title">
	<div class="city__stage">
		<?php get_template_part( 'template-parts/video-bg', null, [ 'name' => 'home-city', 'focus' => '50% 55%' ] ); ?>
		<i class="city__side city__side--top" aria-hidden="true"></i><i class="city__side city__side--foot" aria-hidden="true"></i><i class="city__side city__side--start" aria-hidden="true"></i><i class="city__side city__side--end" aria-hidden="true"></i>
		<div class="container city__words">
			<h2 class="section__title" id="city-title"><?php echo log_title( log_text( 'city_title', 'מאחורי כל קו יש אנשים' ) ); ?></h2>
			<span class="city__line" aria-hidden="true"><i class="city__h"></i><i class="city__dot"></i></span>
		</div>
	</div>
</section>

<?php
// The control company's chapter: the title on the page's one line, under it whose company it is and its three roles, and on the end
// third the country in dots, which lights up from north to south with the scroll (src/control/scan.js).
$roles = log_control_roles();
$whose = trim( strtok( log_text( 'control_text', 'לוג משמשת חברת הבקרה של הרשות הממשלתית להתחדשות עירונית: מעקב וניתוח ארצי, התרת חסמים, וחיבור בין השטח לממשל.' ), ':' ) );
?>
<section class="section section--control square" data-section="control" aria-labelledby="control-title" style="--stops:<?php echo count( $roles ); ?>">
	<div class="square__inner">
		<div class="square-world">
			<canvas class="square-world__land" aria-hidden="true"></canvas>
			<span class="level" aria-hidden="true"><i class="level__h"></i><i class="level__dot"></i></span>
			<div class="container square-world__body">
				<span class="square-world__end" aria-hidden="true"></span>
				<div class="square-world__lead">
					<h2 class="section__title" id="control-title"><?php echo log_title( log_text( 'control_title', 'חברת הבקרה' ) ); ?></h2>
				</div>
				<div class="square-world__say">
					<p class="section__lede"><?php echo esc_html( rtrim( $whose, '.' ) . '.' ); ?></p>
				<ol class="square-roles">
					<?php foreach ( $roles as $i => $role ) : ?>
						<li class="square-role">
							<h3><?php echo esc_html( $role['name'] ); ?></h3>
							<?php if ( ! empty( $role['text'] ) ) : ?><p><?php echo esc_html( $role['text'] ); ?></p><?php endif; ?>
							<?php if ( count( $roles ) - 1 === $i ) : ?><a class="btn btn--primary" href="<?php echo esc_url( home_url( '/control/' ) ); ?>"><?php echo esc_html( log_text( 'control_cta', 'לעמוד חברת הבקרה' ) ); ?></a><?php endif; ?>
						</li>
					<?php endforeach; ?>
				</ol>
				</div>
			</div>
		</div>
	</div>
</section>

<?php if ( log_has_clients() || log_show_empty() ) : ?>
<section class="section section--clients section--night" data-section="clients" aria-labelledby="clients-title">
	<div class="container">
		<h2 class="section__title" id="clients-title"><?php echo esc_html( log_text( 'clients_title', 'לקוחות ושותפים' ) ); ?></h2>
		<?php get_template_part( 'template-parts/clients', null, [ 'night' => true ] ); ?>
	</div>
</section>
<?php endif; ?>
<?php get_footer();
