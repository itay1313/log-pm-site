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
	<div class="hero-stage" role="region" aria-label="מפת הפרויקטים של לוג בתלת-ממד, צפון למעלה. גרירה מזיזה, גלילה מקרבת ומרחיקה. כל סימן הוא כפתור עם שם הפרויקט; Enter מתקרב אליו ו-Esc חוזר."></div>
	<div class="hero-labels" aria-hidden="true"></div>
	<p class="hero__loading" role="status"><?php echo log_ring_glyph(); ?><span>טוענים את המפה…</span></p>

	<?php
	// The opening screen is the map and nothing else (LOG, 23.12.2026). The page's headline stays for search engines and
	// screen readers, and comes on screen only where there is no map to show (hero.css, .no-webgl).
	?>
	<div class="hero-lead">
		<h1 class="hero__title" id="hero-title"><?php echo log_title( log_text( 'hero_title', 'מובילים את התכנון וההתחדשות העירונית בישראל' ), true ); // phpcs:ignore WordPress.Security.EscapeOutput -- escaped in log_title() ?></h1>
		<p class="hero__lede"><?php echo esc_html( log_text( 'hero_lede', 'תכנון עירוני בכל קנה מידה: מתכניות מפורטות ועד תכניות מתאר, כוללניות ואסטרטגיות.' ) ); ?></p>
	</div>

	<?php // Three groups on the map's own side. A press leaves only that group on the map; a second press brings all of them back. ?>
	<div class="hero-areas" role="group" aria-label="מה מוצג על המפה">
		<?php foreach ( log_map_areas() as $key => $label ) : ?>
			<button type="button" class="hero-area" data-area="<?php echo esc_attr( $key ); ?>" aria-pressed="false"><?php echo esc_html( $label ); ?></button>
		<?php endforeach; ?>
	</div>
	<p class="screen-reader-text hero-said" role="status"></p>

	<div class="hero-bar">
		<button type="button" class="hero-compass" aria-label="צפון למעלה: חזרה לתצוגת הפתיחה"><svg viewBox="0 0 28 36" aria-hidden="true"><text x="14" y="11" text-anchor="middle">צ</text><path d="M14 16 L20 34 L14 30.5 L8 34 Z"/></svg></button>
		<div class="hero-zoom" role="group" aria-label="זום">
			<button type="button" class="hero-zoom__in" aria-label="התקרבות"><i class="icon icon--plus" aria-hidden="true"></i></button>
			<button type="button" class="hero-zoom__out" aria-label="התרחקות"><i class="icon icon--minus" aria-hidden="true"></i></button>
		</div>
	</div>
	<a class="hero-next" href="#who"><span>על לוג</span><i aria-hidden="true"></i></a>
	<div class="hero-pins"></div>
	<?php // What the camera came down to: the project's name and its facts, on the start side, set like "how we work" (hero/map3d.js). ?>
	<div class="hero-focus" role="region" aria-label="הפרויקט במפה" hidden></div>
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
					<li><a href="<?php echo esc_url( home_url( '/about/#expertise' ) ); ?>">המומחיות שלנו</a></li>
					<li><a href="<?php echo esc_url( home_url( '/about/' ) ); ?>">אודות</a></li>
					<li><a href="<?php echo esc_url( $projects_url ); ?>">הפרויקטים</a></li>
				</ul>
			</div>
			<dl class="drive-figures">
				<?php foreach ( [ 'projects' => 'פרויקטים', 'units' => 'יחידות דיור' ] as $key => $label ) : if ( empty( $stats[ $key ] ) ) { continue; } ?>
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
// The road (src/home/road.js): the practice areas pass overhead as gantry signs, each one held at reading distance,
// with an index of all of them in the corner (built by road.js from this list); then an exit sign opens into
// the control company: its place, its legend and its three roles. Without motion both are ordinary sections;
// the scene is decoration only.
?>
<div class="road" id="road">
<div class="road__scene" aria-hidden="true"><div class="road__plane"></div></div>
<?php
if ( $domains ) : ?>
	<section class="section section--domains gantries" data-section="domains" aria-labelledby="domains-title">
		<div class="container gantries__inner">
			<?php echo $chapter( 3 ); // phpcs:ignore WordPress.Security.EscapeOutput ?>
			<h2 class="section__title" id="domains-title"><?php echo log_title( log_text( 'domains_title', 'תחומי פעילות' ), true ); ?></h2>
			<ul class="domains">
				<?php foreach ( $domains as $d ) : ?>
					<li class="domain" data-count="<?php echo (int) $domain_counts[ $d->slug ]; ?>">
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
// The exit opens onto a place: LOG's own aerial photograph of a roundabout at night, greyed under one even night
// layer (the book: a place that carries text). The grey copy is used when it was uploaded; without the photograph
// the world is plain night. Over it: the legend, and the control company's three roles on one thin line.
$grey  = log_bk_photo_url( 'aerial-night-g.jpg' );
$place = $grey ?: log_bk_photo_url( 'aerial-night.jpg' );
$small = log_bk_photo_url( $grey ? 'aerial-night-s-g.jpg' : 'aerial-night-s.jpg' );
$roles = log_control_roles();
?>
<section class="section section--control exit" data-section="control" aria-labelledby="control-title">
	<div class="container exit__inner">
		<p class="exit-sign" aria-hidden="true"><span class="exit-sign__tag">יציאה</span><span class="exit-sign__name"><?php echo esc_html( log_text( 'control_title', 'חברת הבקרה' ) ); ?></span><i class="exit-sign__arrow"></i></p>
		<div class="exit-world">
			<?php if ( $place ) : ?>
				<figure class="exit-world__place<?php echo $grey ? '' : ' exit-world__place--colour'; ?>" aria-hidden="true"><img src="<?php echo esc_url( $place ); ?>"<?php echo $small ? sprintf( ' srcset="%s 900w, %s 2200w" sizes="100vw"', esc_url( $small ), esc_url( $place ) ) : ''; ?> alt="" width="2200" height="1238" loading="lazy" decoding="async"></figure>
			<?php endif; ?>
			<div class="exit-world__body">
				<div class="exit-world__lead">
				<?php echo $chapter( $chapters ); // phpcs:ignore WordPress.Security.EscapeOutput ?>
				<h2 class="section__title" id="control-title"><?php echo log_title( log_text( 'control_title', 'חברת הבקרה' ), true ); ?></h2>
				<div class="exit-world__say">
					<p class="section__lede"><?php echo esc_html( log_text( 'control_text', 'לוג משמשת חברת הבקרה של הרשות הממשלתית להתחדשות עירונית: מעקב וניתוח ארצי, התרת חסמים, וחיבור בין השטח לממשל.' ) ); ?></p>
					<a class="btn btn--primary" href="<?php echo esc_url( home_url( '/control/' ) ); ?>">לעמוד חברת הבקרה<i class="arrow" aria-hidden="true"></i></a>
				</div>
				</div>
				<?php if ( $roles ) : ?>
					<ol class="exit-roles">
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
<section class="section section--clients" data-section="clients">
	<div class="container">
		<h2 class="section__title"><?php echo log_title( log_text( 'clients_title', 'לקוחות ושותפים' ), true ); ?></h2>
		<?php get_template_part( 'template-parts/clients' ); ?>
	</div>
</section>
<?php endif; ?>
<?php get_footer();
