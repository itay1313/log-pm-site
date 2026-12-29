<?php
/**
 * Template helpers.
 */

defined( 'ABSPATH' ) || exit;

/**
 * Which of the two twin buttons is active (spec v6 §6): "control" on the control page,
 * "projects" on the projects list and project pages, none elsewhere.
 */
function log_twin_state(): string {
	if ( is_page( 'control' ) ) {
		return 'control';
	}
	if ( is_post_type_archive( 'log_project' ) || is_singular( 'log_project' ) ) {
		return 'projects';
	}
	return '';
}

/**
 * A step's number, for the way we work, the control company's roles and the hiring path: two Light digits (the book: a count
 * is always two) over the axis the steps stand on (pages.css). Hidden from screen readers: the <ol> carries the order.
 */
function log_step_number( int $step ): string {
	return '<span class="stage" aria-hidden="true">' . sprintf( '%02d', max( 1, $step ) ) . '</span>';
}

/**
 * The way to a job, one step to a row. The task and the interview are two steps (LOG, 27.12.2026): a list saved in the admin
 * while they were one is read as the two.
 */
function log_careers_path(): array {
	$apart = [
		[ 'name' => 'משימת בית', 'text' => 'משימה קצרה מהעבודה עצמה.' ],
		[ 'name' => 'ראיון מקצועי', 'text' => 'שיחה על המשימה ועל העבודה.' ],
	];
	$rows = log_rows( 'careers_path', [
		[ 'name' => 'קורות חיים', 'text' => 'שולחים מתוך עמוד המשרה.' ],
		[ 'name' => 'שיחת היכרות', 'text' => 'שיחה קצרה עם מי שמגייס לצוות.' ],
		...$apart,
		[ 'name' => 'ברוכים הבאים', 'text' => 'חפיפה מסודרת ואדם שמלווה אתכם בהתחלה.' ],
	], 'option' );
	$path = [];
	foreach ( $rows as $row ) {
		array_push( $path, ...( trim( (string) ( $row['name'] ?? '' ) ) === 'משימת בית וראיון מקצועי' ? $apart : [ $row ] ) );
	}
	return array_slice( $path, 0, 6 );
}

/**
 * The stage row: four steps on one unbroken line, filled to "now" (or all the way when completed),
 * with the stage text under it. $stage is log_project_stage()'s array.
 */
function log_stage_row( array $stage, string $class = '' ): string {
	$done = ! empty( $stage['completed'] );
	return sprintf(
		'<div class="stage-row%1$s%2$s"><span class="stage-row__track" aria-hidden="true" style="--now:%3$d"><i></i><i></i><i></i><i></i><span class="stage-row__fill"></span></span><span class="stage-row__label">%4$s</span></div>',
		$done ? ' stage-row--done' : '',
		$class ? ' ' . esc_attr( $class ) : '',
		$done ? 4 : max( 1, min( 4, (int) $stage['number'] ) ),
		esc_html( $stage['label'] )
	);
}

/**
 * The route number of the current page: its place in the header's order (01 פרויקטים … 06 צרו קשר), the same
 * number its row carries in the menu. Item pages take their area's number; home is 00; anything else has none.
 */
function log_route_number(): ?int {
	if ( is_front_page() ) {
		return 0;
	}
	foreach ( log_nav_items() as $i => [ , , $current ] ) {
		if ( $current ) {
			return $i + 1;
		}
	}
	return null;
}

/** A route shield (works orange, navy keyline) for a heading; the current page's number by default. */
function log_route_shield( ?int $n = -1 ): string {
	$n = $n === -1 ? log_route_number() : $n;
	return $n === null ? '' : sprintf( '<span class="shield" aria-hidden="true">%02d</span>', $n );
}

/**
 * A headline, closed by a period: the brand book's rule is one short line that ends in a period.
 * A headline that already ends in ? ! … or : keeps its own mark; a trailing period is set again in its span.
 * The period is the orange dot, round, in every headline: the font's own is a white square (itay, 29.12.2026).
 * Returns escaped HTML.
 */
function log_title( string $text, bool $dot = true ): string {
	$text = trim( $text );
	if ( $text === '' || preg_match( '/[?!…:]$/u', $text ) ) {
		return esc_html( $text );
	}
	// The last word and its period are tied (.title-end, nowrap): a period never wraps onto a line of its own.
	if ( ! preg_match( '/^(.*\s)?(\S+)$/su', rtrim( $text, '.' ), $m ) ) {
		return esc_html( $text );
	}
	return esc_html( $m[1] ?? '' ) . '<span class="title-end">' . esc_html( $m[2] ) . '<span class="period' . ( $dot ? ' period--dot' : '' ) . '">.</span></span>';
}

/** A project's name, escaped; a dash stays with the word before it, never first on a line (map3d.js does the same). */
function log_name( string $text ): string {
	return preg_replace( '/(\S+ (?:–|-|&#8211;))(?= )/u', '<span class="tied">$1</span>', esc_html( $text ) );
}

/**
 * The logo's O as the split circle (four quarters, orange and grey, cut where the O is cut) in the line's one weight:
 * the map's loading sign, turning the way a roundabout turns.
 */
function log_ring_glyph(): string {
	return '<span class="ring-glyph" aria-hidden="true">' . log_circle( 'split', '', [ 'draw' => '' ] ) . '</span>';
}

/** The distance plate at the end of a title band ("94 פרויקטים"); nothing when there is nothing to count. */
function log_sheet_label( string $extra = '' ): string {
	return $extra !== '' ? sprintf( '<p class="sheet-label">%s</p>', esc_html( $extra ) ) : '';
}

/**
 * Hebrew-style number formatting (1,500) with a unit.
 */
function log_number( $n, string $unit = '' ): string {
	if ( $n === null || $n === '' ) {
		return '';
	}
	return number_format_i18n( (float) $n ) . ( $unit ? ' ' . $unit : '' );
}

/**
 * Newline-separated textarea → <ul>.
 */
function log_lines_to_list( ?string $text, string $class = '' ): string {
	if ( ! $text ) {
		return '';
	}
	$items = array_filter( array_map( 'trim', preg_split( '/\r\n|\r|\n/', $text ) ) );
	if ( ! $items ) {
		return '';
	}
	$out = '<ul' . ( $class ? ' class="' . esc_attr( $class ) . '"' : '' ) . '>';
	foreach ( $items as $item ) {
		$out .= '<li>' . esc_html( ltrim( $item, '-•· ' ) ) . '</li>';
	}
	return $out . '</ul>';
}

/**
 * "חולון · עיריית חולון": the city and the authority, once each (ArcGIS often gives the same name).
 */
function log_project_place( int $id ): string {
	$parts = [ (string) log_field( 'city', $id, '' ) ];
	$auth  = get_the_terms( $id, 'log_authority' );
	if ( $auth && ! is_wp_error( $auth ) ) {
		$parts[] = $auth[0]->name;
	}
	return implode( ' · ', array_unique( array_filter( array_map( 'trim', $parts ) ) ) );
}

/**
 * "התחדשות עירונית · חולון": domain, then place. Plain text, escaped.
 */
function log_project_meta_line( int $id ): string {
	$parts  = [];
	$domain = get_the_terms( $id, 'log_domain' );
	if ( $domain && ! is_wp_error( $domain ) ) {
		$parts[] = $domain[0]->name;
	}
	$parts[] = log_project_place( $id );
	return esc_html( implode( ' · ', array_filter( $parts ) ) );
}

/**
 * Lower-case haystack for the client-side search on cards and lists: name, city, authority, client, plan number.
 */
function log_project_search_text( int $id ): string {
	return mb_strtolower( implode( ' ', array_filter( [ get_the_title( $id ), log_project_place( $id ), ( $c = log_project_client( $id ) ) ? get_the_title( $c ) : '', log_field( 'plan_number', $id ) ] ) ) );
}

/**
 * What a card or a list row carries for the client-side search and filters (src/filter.js), as data-* attributes.
 */
function log_project_data( int $id ): string {
	$data = [
		'id'        => (string) $id,
		'type'      => log_project_plan_type( $id ),
		'stage'     => log_project_stage( $id )['slug'],
		'client'    => rawurldecode( log_project_client( $id )?->post_name ?? '' ),
		'domain'    => log_first_term_slug( $id, 'log_domain' ) ?? '',
		'authority' => rawurldecode( log_first_term_slug( $id, 'log_authority' ) ?? '' ),
		'area'      => log_project_map_area( $id, log_first_term( $id, 'log_domain' ) ) ?? '',
		'search'    => log_project_search_text( $id ),
	];
	return implode( ' ', array_map( static fn( $k, $v ) => sprintf( 'data-%s="%s"', $k, esc_attr( $v ) ), array_keys( $data ), $data ) );
}

/**
 * Public projects (approved, published, not stopped), as post objects. Cached per request.
 *
 * @return WP_Post[]
 */
function log_public_projects(): array {
	static $posts = null;
	if ( $posts === null ) {
		$posts = array_values( array_filter(
			log_approved_projects_query()->posts,
			static fn( $p ) => log_project_is_public( $p->ID )
		) );
	}
	return $posts;
}

/**
 * Where the public projects stand, [lng, lat] to about a kilometre: the menu lights them on its drawing of the country.
 *
 * @return array<int, array{0:float, 1:float}>
 */
function log_project_points(): array {
	$out = [];
	foreach ( log_public_projects() as $p ) {
		$lat = (float) log_field( 'lat', $p->ID );
		$lng = (float) log_field( 'lng', $p->ID );
		if ( $lat && $lng ) {
			$out[ round( $lng, 2 ) . ',' . round( $lat, 2 ) ] = [ round( $lng, 2 ), round( $lat, 2 ) ];
		}
	}
	return array_values( $out );
}

/**
 * The three filters with their options and counts over the given projects: plan type, planning status, client
 * (LOG, 24.12.2026: a visitor looks for a kind of plan and for whom it was done, not for a practice area or an authority).
 *
 * @param WP_Post[] $projects
 * @return array<string, array{label:string, all:string, options:array<int, array{value:string, name:string, count:int}>}>
 */
function log_project_filters( array $projects ): array {
	$found = [ 'type' => [], 'stage' => [], 'client' => [] ]; // value => [ name, count ]
	$add   = static function ( string $key, string $value, string $name ) use ( &$found ): void {
		if ( $value !== '' ) {
			$found[ $key ][ $value ] = [ $name, ( $found[ $key ][ $value ][1] ?? 0 ) + 1 ];
		}
	};
	foreach ( $projects as $p ) {
		$type   = log_project_plan_type( $p->ID );
		$stage  = log_project_stage( $p->ID );
		$client = log_project_client( $p->ID );
		$add( 'type', $type, $type );
		$add( 'stage', $stage['slug'], $stage['name'] );
		$add( 'client', rawurldecode( $client?->post_name ?? '' ), $client ? html_entity_decode( get_the_title( $client ), ENT_QUOTES, 'UTF-8' ) : '' );
	}
	// Types from the general to the particular, stages in the order they happen, clients by name.
	$rank  = [ 'type' => array_flip( [ 'מדיניות', 'מתארית', 'מפורטת', 'אחר' ] ), 'stage' => array_flip( array_keys( log_stage_terms() ) ) ];
	$out   = [];
	foreach ( [ 'type' => [ 'סוג תכנית', 'כל הסוגים' ], 'stage' => [ 'סטטוס תכנוני', 'כל הסטטוסים' ], 'client' => [ 'לקוח', 'כל הלקוחות' ] ] as $key => [ $label, $all ] ) {
		uksort( $found[ $key ], static fn( $a, $b ) => isset( $rank[ $key ] ) ? ( $rank[ $key ][ $a ] ?? 99 ) <=> ( $rank[ $key ][ $b ] ?? 99 ) : strcoll( $found[ $key ][ $a ][0], $found[ $key ][ $b ][0] ) );
		$options = [];
		foreach ( $found[ $key ] as $value => [ $name, $count ] ) {
			$options[] = [ 'value' => (string) $value, 'name' => $name, 'count' => $count ];
		}
		if ( $options ) {
			$out[ $key ] = [ 'label' => $label, 'all' => $all, 'options' => $options ];
		}
	}
	return $out;
}

/**
 * The two offices from the settings page, in display order. Offices without an address or phone are skipped.
 *
 * @return array<int, array{name:string, address:string, phone:string, email:string, nav:string}>
 */
function log_offices(): array {
	$out = [];
	foreach ( [ 'tlv' => 'תל אביב', 'jlm' => 'ירושלים' ] as $key => $name ) {
		$office = [
			'name'    => $name,
			'address' => (string) log_option( "{$key}_address", '' ),
			'phone'   => (string) log_option( "{$key}_phone", '' ),
			'email'   => (string) log_option( "{$key}_email", '' ),
			'nav'     => (string) log_option( "{$key}_nav_url", '' ),
		];
		if ( $office['address'] || $office['phone'] ) {
			$out[] = $office;
		}
	}
	return $out;
}

/**
 * Header and footer links (spec v6 §6), in the spec's order. Fixed in code so the order can't drift.
 * Each: [label, url, is_current, the menu's drawing for it (src/menu.js)].
 *
 * @return array<int, array{0:string, 1:string, 2:bool, 3:string}>
 */
function log_nav_items(): array {
	$page  = static fn( string $slug ) => ( $p = get_page_by_path( $slug ) ) ? get_permalink( $p ) : home_url( "/$slug/" );
	$items = [
		[ 'פרויקטים', get_post_type_archive_link( 'log_project' ), is_post_type_archive( 'log_project' ) || is_singular( 'log_project' ), 'projects' ],
		[ 'חברת הבקרה', $page( 'control' ), is_page( 'control' ), 'control' ],
		[ 'אודות', $page( 'about' ), is_page( 'about' ), 'about' ],
		[ 'מרכז ידע', get_post_type_archive_link( 'log_knowledge' ), is_post_type_archive( 'log_knowledge' ) || is_singular( 'log_knowledge' ), 'knowledge' ],
		[ 'קריירה', get_post_type_archive_link( 'log_job' ), is_post_type_archive( 'log_job' ) || is_singular( 'log_job' ), 'careers' ],
		[ 'צרו קשר', $page( 'contact' ), is_page( 'contact' ), 'contact' ],
	];
	return log_nav_open( $items );
}

/** Whether the knowledge centre has anything to show. While it's empty visitors don't get a road to it; editors still do. */
function log_knowledge_open(): bool {
	return (int) ( wp_count_posts( 'log_knowledge' )->publish ?? 0 ) > 0 || log_show_empty();
}

/** Drops the knowledge centre's row (4th) from a nav-ordered list while it's closed, and renumbers what's left. */
function log_nav_open( array $rows ): array {
	if ( ! log_knowledge_open() ) {
		unset( $rows[3] );
	}
	return array_values( $rows );
}

/**
 * The menu's distance column: what lies down each road, in the same order as log_nav_items().
 * Counts are live; a road with nothing to count gets a short line instead.
 *
 * @return array<int, string>
 */
function log_nav_distances(): array {
	static $out = null; // the menu and the footer both read it
	if ( $out !== null ) {
		return $out;
	}
	$plural = static fn( int $n, string $one, string $many ) => $n === 1 ? $one : sprintf( $many, number_format_i18n( $n ) );
	$jobs   = count( get_posts( [ 'post_type' => 'log_job', 'posts_per_page' => -1, 'fields' => 'ids', 'meta_key' => 'is_open', 'meta_value' => '1', 'no_found_rows' => true ] ) );
	$items  = (int) ( wp_count_posts( 'log_knowledge' )->publish ?? 0 );
	$phone  = log_offices()[0]['phone'] ?? '';
	return $out = log_nav_open( [
		$plural( count( log_public_projects() ), 'פרויקט אחד', '%s פרויקטים' ),
		'הבקרה הלאומית בהתחדשות עירונית',
		'האנשים, הערכים, המשרדים',
		$items ? $plural( $items, 'פריט אחד', '%s פריטים' ) : 'מאמרים, ניירות עמדה, חדשות',
		$jobs ? $plural( $jobs, 'משרה פתוחה אחת', '%s משרות פתוחות' ) : 'אין משרות פתוחות כרגע',
		$phone ?: 'תל אביב · ירושלים',
	] );
}

/** Whether any client logo is approved for the site (the clients block hides for visitors when none is). */
function log_has_clients(): bool {
	static $has = null;
	if ( $has === null ) {
		$has = (bool) get_posts( [ 'post_type' => 'log_client', 'posts_per_page' => 1, 'fields' => 'ids', 'meta_key' => 'logo_approved', 'meta_value' => '1' ] );
	}
	return $has;
}

/** An empty block shows to editors (with what goes there) and disappears for visitors. */
function log_show_empty(): bool {
	return current_user_can( 'edit_pages' );
}

/**
 * LOG's own photograph for an opening that has no picture of its own yet. The file lives in uploads/log-brand/
 * with the brand book's photographs (never in the public repository); '' while it hasn't been uploaded.
 * Both crops are 2200 wide, with a 900-wide "-s" copy for phones.
 */
function log_own_photo( string $file, string $alt, int $height ): string {
	$url = log_bk_photo_url( $file );
	if ( $url === '' ) {
		return '';
	}
	$small = log_bk_photo_url( str_replace( '.jpg', '-s.jpg', $file ) );
	return sprintf(
		'<img src="%s"%s alt="%s" width="2200" height="%d" fetchpriority="high" decoding="async">',
		esc_url( $url ),
		$small ? sprintf( ' srcset="%s 900w, %s 2200w" sizes="(min-width: 1400px) 1320px, 92vw"', esc_url( $small ), esc_url( $url ) ) : '',
		esc_attr( $alt ),
		$height
	);
}

/**
 * The control company's three roles: the rows the editor wrote on the control page, or this fallback copy.
 * The control page lists them in full and the home page's way into the control company shows the same three,
 * so both read them from here. tools/sync-text-defaults.py copies this fallback into the page's ACF group.
 *
 * @return array<int, array{name?: string, text?: string}>
 */
function log_control_roles(): array {
	$page = get_page_by_path( 'control' );
	return array_slice( log_rows( 'roles', [
		[ 'name' => 'מעקב וניתוח ארצי', 'text' => 'תמונת מצב של כל פרויקטי הפינוי-בינוי במדינה, מעודכנת ומאומתת.' ],
		[ 'name' => 'התרת חסמים בירוקרטיים', 'text' => 'זיהוי מה תוקע פרויקט, ומי יכול לשחרר אותו.' ],
		[ 'name' => 'חיבור בין השטח לממשל', 'text' => 'מינהלות, מוסדות תכנון ומשרדי ממשלה סביב שולחן אחד.' ],
	], $page ? $page->ID : false ), 0, 3 );
}

/**
 * The stock team picture (Unsplash License): opens the careers page until the settings page gets a picture, and
 * the About page wherever LOG's own team photograph isn't on the server.
 */
function log_team_standin(): string {
	$file = static fn( int $w ): string => esc_url( LOG_THEME_URI . "/assets/img/about-team-$w.webp" );
	return sprintf(
		'<img src="%s" srcset="%s 800w, %s 1400w, %s 2000w" sizes="(min-width: 700px) 92vw, max(92vw, 372px)" alt="%s" width="2000" height="1334" fetchpriority="high" decoding="async">',
		$file( 1400 ),
		$file( 800 ),
		$file( 1400 ),
		$file( 2000 ),
		esc_attr( 'שלושה עובדים על נתונים ותכניות סביב שולחן במשרד מואר' )
	);
}

/**
 * One picture of a gallery, as an ACF image or a stand-in (log_standins()), in the size the place needs. $sizes is the
 * width it stands at, as in the sizes attribute; $attr adds attributes. An uploaded picture brings WordPress's own list.
 */
function log_gallery_img( array $img, string $sizes, array $attr = [] ): string {
	$srcset = $img['srcset'] ?? ( empty( $img['ID'] ) ? '' : (string) wp_get_attachment_image_srcset( (int) $img['ID'], 'log-card' ) );
	$attr   = [ 'src' => $img['sizes']['log-card'] ?? $img['url'], 'alt' => $img['alt'] ?? '', 'loading' => 'lazy', 'decoding' => 'async' ] + ( $srcset ? [ 'srcset' => $srcset, 'sizes' => $sizes ] : [] ) + $attr;
	$html   = '';
	foreach ( $attr as $k => $v ) {
		$html .= sprintf( ' %s="%s"', $k, esc_attr( (string) $v ) );
	}
	return "<img$html>";
}

/**
 * The public projects as the list shows them: featured first, then newest.
 */
function log_projects_in_order(): array {
	static $list = null;
	if ( null === $list ) {
		$list = log_public_projects();
		usort( $list, static fn( $a, $b ) => ( (int) log_field( 'featured', $b->ID ) <=> (int) log_field( 'featured', $a->ID ) ) ?: strcmp( $b->post_date, $a->post_date ) ?: $a->ID <=> $b->ID );
	}
	return $list;
}

/**
 * A project without a photograph shows a real picture of an Israeli city until LOG uploads its own
 * (assets/img/standin/projects/, made by tools/project-photos.py, sources in SOURCES.md). It is never the project
 * itself, and log_standin_note() says so wherever one shows.
 *
 * Walking the list in its own order, a project takes a picture of its own city, if one hasn't just been shown, and
 * otherwise the picture that was shown longest ago. One place never gets the same picture twice while there are others,
 * so neighbours don't match in the list or in a search for a city, and the tile and the project's page agree.
 * Projects with a photograph of their own keep their turn, so uploading one doesn't move the others.
 */
function log_project_standin( int $pid ): string {
	static $of = null;
	if ( null === $of ) {
		// Picture => its city. The order alternates: from above, a building, a skyline. '!' = known by its shore, for its own city only.
		$pictures = [
			'quarter' => 'מודיעין', 'cranes' => 'תל אביב', 'houses' => 'חולון', 'balconies' => 'תל אביב', 'circle' => 'אום אל', 'gold' => 'תל אביב',
			'blocks' => 'חולון', 'facade' => 'רמת גן', 'roofs' => 'אום אל', 'tower' => 'תל אביב', 'terraces' => 'תל אביב', 'slabs' => 'תל אביב',
			'slope' => 'אום אל', 'site' => 'תל אביב', 'courts' => 'מודיעין', 'pair' => 'תל אביב', 'school' => 'אום אל', 'ayalon' => 'תל אביב',
			'old-north' => 'תל אביב', 'offices' => 'רמת גן',
			'haifa-1' => '!חיפה', 'haifa-2' => '!חיפה', 'netanya' => '!נתניה', 'ashdod-1' => '!אשדוד', 'ashdod-2' => '!אשדוד', 'ashkelon' => '!אשקלון',
		];
		$gap  = 9; // tiles before a city's own picture may come back: more than two rows of the widest grid
		$last = array_fill_keys( array_keys( $pictures ), -100 );
		$seen = [];
		$of   = [];
		foreach ( log_projects_in_order() as $i => $p ) {
			$place = log_project_place( $p->ID );
			$home  = static fn( string $city ) => str_contains( $place, ltrim( $city, '!' ) );
			$fit   = array_filter( $pictures, static fn( $city ) => '!' !== $city[0] || $home( $city ) );
			$fit   = array_diff_key( $fit, $seen[ $place ] ?? [] ) ?: $fit;
			$own   = array_filter( $fit, static fn( $city, $name ) => $home( $city ) && $i - $last[ $name ] >= $gap, ARRAY_FILTER_USE_BOTH );
			$from  = array_intersect_key( $last, $own ?: $fit );
			$pick  = array_search( min( $from ), $from, true );
			$last[ $pick ] = $i;
			$of[ $p->ID ]  = $pick;
			$seen[ $place ][ $pick ] = true;
		}
	}
	return $of[ $pid ] ?? 'quarter';
}

/**
 * The picture itself, in the two sizes it comes in. Its alt is empty: it says nothing about the project.
 */
function log_project_standin_img( int $pid, array $attr = [] ): string {
	$src  = LOG_THEME_URI . '/assets/img/standin/projects/' . log_project_standin( $pid );
	$attr = $attr + [ 'src' => $src . '.webp', 'srcset' => "$src.webp 800w, $src-wide.webp 1440w", 'sizes' => '(max-width: 760px) 100vw, 380px', 'width' => 800, 'height' => 600, 'alt' => '', 'decoding' => 'async' ];
	$html = '';
	foreach ( $attr as $k => $v ) {
		$html .= sprintf( ' %s="%s"', $k, esc_attr( (string) $v ) );
	}
	return "<img$html>";
}

/**
 * One quiet line that says the pictures are stand-ins. It goes by itself: no project in $ids without a photograph, no line.
 */
function log_standin_note( array $ids, string $class = '' ): string {
	$missing = array_filter( $ids, static fn( $id ) => ! has_post_thumbnail( $id ) );
	if ( ! $missing ) {
		return '';
	}
	return sprintf( '<p class="%s">%s</p>', esc_attr( trim( 'standin-note ' . $class ) ), esc_html( count( $ids ) > 1 ? 'התמונות להמחשה' : 'התמונה להמחשה' ) );
}

/**
 * Stock pictures that stand in an empty gallery until LOG uploads its own (assets/img/standin/, sources and
 * license in its SOURCES.md). Each one has the shape of an ACF image, so the templates draw it like a real one.
 */
function log_standins( string $set ): array {
	$sets = [
		'jlm'     => [ 'הרכבת הקלה ברחוב יפו בירושלים', 'בניין מגורים מאבן ירושלמית עם מרפסות', 'בניין אבן, דקלים והרכבת הקלה ליד החומה' ],
		'tlv'     => [ 'קשת לבנה של בניין באוהאוס מעל צמרות עצים', 'שדרה בתל אביב עם דקלים, הולכי רגל ורוכבי אופניים', 'נתיבי איילון והמגדלים בלילה' ],
		'life'    => [ 'שלושה אנשים רכונים מעל תכנית, במבט מלמעלה', 'צוות סביב שולחן עם תכניות פרושות', 'אדם עובד ליד שולחן עם מודל' ],
		'careers' => [ 'שניים עובדים על תכנית ליד מסכי שרטוט', 'צוות סביב תכנית פרושה על שולחן, במבט מלמעלה', 'מודל של שכונת מגורים', 'ידיים מצביעות על תכנית פרושה על שולחן', 'מפת עיר, עפרונות ויד שמסמנת עליה' ],
	];
	$out = [];
	foreach ( $sets[ $set ] ?? [] as $i => $alt ) {
		$stem  = LOG_THEME_URI . '/assets/img/standin/' . $set . '-' . ( $i + 1 );
		$url   = "$stem.webp";
		$out[] = [ 'url' => $url, 'srcset' => $set === 'careers' ? "$stem-s.webp 520w, $url 1000w" : "$stem-s.webp 320w, $url 640w", 'sizes' => [ 'log-card' => $url, 'log-wide' => $url ], 'alt' => $alt ];
	}
	return $out;
}

/** The About page's two opening paragraphs until someone writes them in the page's editor. */
function log_about_intro(): string {
	return "<p>הצוות של לוג רב-תחומי: אדריכלות, תכנון עיר ואזור, מדיניות ציבורית, הנדסה, גיאוגרפיה וחברה.</p>\n"
		. '<p>אנחנו עובדים משני משרדים, בירושלים ובתל אביב, ומלווים רשויות, משרדי ממשלה ויזמים בכל הארץ.</p>';
}

/** The editor opens with the paragraphs that are live, never empty: the same promise the text fields keep (log-core/inc/acf.php). */
add_filter( 'the_editor_content', function ( $content ) {
	$screen = is_admin() ? get_current_screen() : null;
	$post   = get_post();
	if ( ! $screen || $screen->base !== 'post' || ! $post || trim( (string) $content ) !== '' || $post->post_content !== '' ) {
		return $content;
	}
	return $post->post_type === 'page' && log_page_template( $post->ID ) === 'page-about.php' ? log_about_intro() : $content;
}, 5 );
