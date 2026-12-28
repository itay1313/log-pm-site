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
$has_domains = (bool) $areas;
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
			<?php echo $chapter( 1 ); // phpcs:ignore WordPress.Security.EscapeOutput ?>
			<h2 class="section__title" id="who-title"><?php echo log_title( log_text( 'who_title', 'מתכננים. מחברים. מובילים.' ), true ); ?></h2>
		</div>
		<div class="sheet-band">
			<span class="sheet-cross" aria-hidden="true"><i class="sheet-cross__h"></i><i class="sheet-cross__v"></i><i class="sheet-cross__dot"></i></span>
			<div class="who__text">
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
				<li><?php echo log_step_number( $i + 1 ); ?><h3><?php echo esc_html( $step['name'] ); ?></h3><?php if ( ! empty( $step['text'] ) ) : ?><p><?php echo esc_html( $step['text'] ); ?></p><?php endif; ?></li>
			<?php endforeach; ?>
		</ol>
		<p class="section__lede"><?php echo esc_html( log_text( 'process_tagline', 'נתונים, GIS, כלי עבודה ושיתוף בין אנשי מקצוע הם חלק מהעבודה, לא תוספת לה.' ) ); ?></p>
	</div>
</section>
</div>

<?php
// The practice areas (src/home/areas.js, areas.css): the rows on the start third, and on the other two a town in the thin
// line with a plan in it for every area (inc/planned-city.php). The plan of the row at hand is the orange one.
if ( $areas ) : ?>
<section class="section section--domains areas" data-section="domains" aria-labelledby="domains-title">
	<div class="container areas__inner">
		<div class="areas__words">
			<?php echo $chapter( 3 ); // phpcs:ignore WordPress.Security.EscapeOutput ?>
			<h2 class="section__title" id="domains-title"><?php echo log_title( log_text( 'domains_title', 'תחומי פעילות' ), true ); ?></h2>
		</div>
		<div class="areas__city"><?php echo log_planned_city(); // phpcs:ignore WordPress.Security.EscapeOutput -- built in log_planned_city() ?></div>
		<ul class="domains">
			<?php foreach ( $areas as $a ) : ?>
				<li class="domain" data-area="<?php echo esc_attr( $a['key'] ); ?>">
					<a class="domain__link" href="<?php echo esc_url( add_query_arg( $a['param'], $a['key'], $projects_url ) ); ?>">
						<h3 class="domain__name"><?php echo esc_html( $a['name'] ); ?></h3>
						<?php if ( $a['line'] ) : ?><p class="domain__line"><?php echo esc_html( $a['line'] ); ?></p><?php endif; ?>
						<p class="domain__count"><?php echo $a['count'] === 1 ? 'פרויקט אחד' : esc_html( sprintf( '%s פרויקטים', number_format_i18n( $a['count'] ) ) ); ?></p>
					</a>
				</li>
			<?php endforeach; ?>
		</ul>
	</div>
</section>
<?php endif; ?>

<?php
// The control company's chapter stands on its own drawing: the country in dots, and the orange line that goes down over
// it and lights it (src/control/scan.js). Over plain night, with the legend and the company's three roles on one line.
$roles = log_control_roles();
?>
<section class="section section--control square" data-section="control" aria-labelledby="control-title">
	<div class="container square__inner">
		<div class="square-world">
			<canvas class="square-world__land" aria-hidden="true"></canvas>
			<div class="square-world__body">
				<div class="square-world__lead">
				<?php echo $chapter( $chapters ); // phpcs:ignore WordPress.Security.EscapeOutput ?>
				<h2 class="section__title" id="control-title"><?php echo log_title( log_text( 'control_title', 'חברת הבקרה' ), true ); ?></h2>
				<div class="square-world__say">
					<p class="section__lede"><?php echo esc_html( log_text( 'control_text', 'לוג משמשת חברת הבקרה של הרשות הממשלתית להתחדשות עירונית: מעקב וניתוח ארצי, התרת חסמים, וחיבור בין השטח לממשל.' ) ); ?></p>
					<a class="btn btn--primary" href="<?php echo esc_url( home_url( '/control/' ) ); ?>"><?php echo esc_html( log_text( 'control_cta', 'לעמוד חברת הבקרה' ) ); ?></a>
				</div>
				</div>
				<?php if ( $roles ) : ?>
					<ol class="square-roles">
						<?php foreach ( $roles as $i => $r ) : ?>
							<li style="--i: <?php echo (int) $i; ?>"><?php echo log_step_number( $i + 1 ); ?><h3><?php echo esc_html( $r['name'] ?? '' ); ?></h3><?php if ( ! empty( $r['text'] ) ) : ?><p><?php echo esc_html( $r['text'] ); ?></p><?php endif; ?></li>
						<?php endforeach; ?>
					</ol>
				<?php endif; ?>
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
