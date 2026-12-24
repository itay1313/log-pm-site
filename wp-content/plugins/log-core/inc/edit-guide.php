<?php
/**
 * Where everything on the site is edited. Two ways in, one list:
 * - on the site, "מה עורכים כאן" in the admin bar names the parts of the page you are looking at;
 * - in wp-admin, the first box on the dashboard lists every page and every list.
 */

defined( 'ABSPATH' ) || exit;

/** A list screen, a page's edit screen or a settings page: [ label, url, what is there ]; null when this user can't open it. */
function log_edit_link( string $what ): ?array {
	static $lists = [
		'log_project'   => [ 'פרויקטים', 'נתונים, סיפור, תמונות, מיקום במפה ואישור לפרסום' ],
		'log_person'    => [ 'צוות', 'תמונה, שם, תפקיד ויחידה' ],
		'log_job'       => [ 'משרות', 'פתיחה, סגירה ונוסח' ],
		'log_knowledge' => [ 'מרכז ידע', 'מאמרים, ניירות עמדה וחדשות' ],
		'log_post'      => [ 'פוסטים ברשתות', 'הפוסטים שב"מה חדש"' ],
	];
	static $pages = [
		'home'          => [ 'עמוד הבית', 'כל הטקסטים, והלוגואים של הלקוחות' ],
		'control'       => [ 'חברת הבקרה', 'טקסטים, תפקידים, שיטת העבודה ומספרים' ],
		'about'         => [ 'אודות והצוות', 'הסיפור, הערכים, תמונת הצוות והגלריות' ],
		'contact'       => [ 'צור קשר', 'כותרת העמוד' ],
		'accessibility' => [ 'הצהרת נגישות', '' ],
		'privacy'       => [ 'מדיניות פרטיות', '' ],
		'cookies'       => [ 'מדיניות עוגיות', '' ],
	];
	if ( isset( $lists[ $what ] ) ) {
		return current_user_can( 'edit_others_posts' ) ? [ $lists[ $what ][0], admin_url( "edit.php?post_type=$what" ), $lists[ $what ][1] ] : null;
	}
	if ( isset( $pages[ $what ] ) ) {
		$id  = $what === 'home' ? (int) get_option( 'page_on_front' ) : (int) ( get_page_by_path( $what )->ID ?? 0 );
		$url = $id ? get_edit_post_link( $id, 'raw' ) : null;
		return $url ? [ $pages[ $what ][0], $url, $pages[ $what ][1] ] : null;
	}
	$acf = function_exists( 'acf_add_options_page' );
	return match ( true ) {
		$what === 'logos' && log_logos_can()                        => [ 'לוגואים של לקוחות', log_logos_url(), 'העלאת כמה יחד, החלפה וסדר' ],
		$what === 'domains' && current_user_can( 'manage_categories' ) => [ 'תחומי פעילות', admin_url( 'edit-tags.php?taxonomy=log_domain&post_type=log_project' ), 'שם, משפט וסדר' ],
		$what === 'texts' && $acf && current_user_can( 'edit_pages' )  => [ 'טקסטים כלליים', admin_url( 'admin.php?page=log-texts' ), 'כותרת, תחתית, פרויקטים, קריירה, מרכז ידע ו-404' ],
		$what === 'contacts' && $acf && current_user_can( 'edit_pages' ) => [ 'פרטי קשר', admin_url( 'admin.php?page=log-contact' ), 'משרדים, טלפונים, מיילים ורשתות' ],
		default                                                     => null,
	};
}

/** What the page being viewed is made of, in the order it is read. */
function log_edit_parts(): array {
	return match ( true ) {
		is_front_page()                                                     => [ 'home', 'logos', 'domains', 'log_project', 'texts', 'contacts' ],
		is_page( 'about' )                                                  => [ 'about', 'log_person', 'domains', 'logos', 'texts', 'contacts' ],
		is_page( 'control' )                                                => [ 'control', 'log_person', 'log_knowledge', 'texts', 'contacts' ],
		is_page( 'contact' )                                                => [ 'contact', 'contacts', 'texts' ],
		is_post_type_archive( 'log_project' ) || is_singular( 'log_project' ) => [ 'log_project', 'texts', 'domains', 'contacts' ],
		is_post_type_archive( 'log_job' ) || is_singular( 'log_job' )         => [ 'texts', 'log_job', 'about', 'contacts' ],
		is_post_type_archive( 'log_knowledge' ) || is_singular( 'log_knowledge' ) => [ 'log_knowledge', 'log_post', 'texts', 'contacts' ],
		is_page( 'brand' )                                                  => [],
		default                                                             => [ 'texts', 'contacts' ],
	};
}

add_action( 'admin_bar_menu', function ( WP_Admin_Bar $bar ) {
	if ( is_admin() || ! current_user_can( 'edit_pages' ) ) {
		return;
	}
	$links = array_filter( array_combine( $parts = log_edit_parts(), array_map( 'log_edit_link', $parts ) ) );
	if ( ! $links ) {
		return;
	}
	$bar->add_node( [ 'id' => 'log-edit', 'title' => 'מה עורכים כאן', 'href' => reset( $links )[1] ] );
	foreach ( $links as $key => [ $label, $url ] ) {
		$bar->add_node( [ 'parent' => 'log-edit', 'id' => "log-edit-$key", 'title' => esc_html( $label ), 'href' => $url ] );
	}
}, 81 );

add_action( 'wp_dashboard_setup', function () {
	if ( current_user_can( 'edit_pages' ) ) {
		wp_add_dashboard_widget( 'log_edit_guide', 'עריכת האתר', 'log_edit_guide', null, null, 'normal', 'high' );
	}
} );

function log_edit_guide(): void {
	$groups = [
		'עמודים'      => [ 'home', 'control', 'about', 'contact', 'accessibility', 'privacy', 'cookies' ],
		'תוכן שמתחדש' => [ 'logos', 'log_project', 'domains', 'log_person', 'log_job', 'log_knowledge', 'log_post' ],
		'בכל האתר'    => [ 'texts', 'contacts' ],
	];
	foreach ( $groups as $title => $parts ) {
		$links = array_filter( array_map( 'log_edit_link', $parts ) );
		if ( ! $links ) {
			continue;
		}
		echo '<h3>' . esc_html( $title ) . '</h3><ul>';
		foreach ( $links as [ $label, $url, $about ] ) {
			printf( '<li><a href="%s">%s</a>%s</li>', esc_url( $url ), esc_html( $label ), $about ? ' <span class="description">' . esc_html( $about ) . '</span>' : '' );
		}
		echo '</ul>';
	}
}
