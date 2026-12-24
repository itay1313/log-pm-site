<?php
/**
 * The logo board: every client logo on one screen, set the way the site shows them (לקוחות ושותפים → לוגואים באתר,
 * and inside the home page's own edit screen). Many files go up at once; a file named like a client replaces that
 * client's logo. Order, group, name and showing are changed in place and saved at once.
 *
 * A logo is a log_client's picture, so nothing here deletes a client (projects point at them): "off the site" only
 * clears logo_approved, and a replaced file stays in the media library.
 * The site's strip (theme template-parts/clients.php) reads the same helpers, so board and strip can't disagree.
 */

defined( 'ABSPATH' ) || exit;

/** The strip's groups in the order the site shows them (LOG, 24.12.2026: government bodies first). */
function log_logo_groups(): array {
	return [
		'government' => 'גופים ממשלתיים',
		'authority'  => 'רשויות מקומיות',
		'developer'  => 'יזמים',
		'other'      => 'אחר',
	];
}

/** A client's group; anything unset or unknown stands with the last. */
function log_client_group( int $id ): string {
	$type = (string) get_post_meta( $id, 'body_type', true );
	return isset( log_logo_groups()[ $type ] ) ? $type : 'other';
}

/**
 * A client's logo: the vector file if there is one, otherwise the featured image. Null when it has neither.
 *
 * @return array{src:string, w:int, h:int}|null
 */
function log_client_logo( int $id ): ?array {
	$svg = (int) get_post_meta( $id, 'logo_svg', true );
	$src = $svg ? wp_get_attachment_url( $svg ) : false;
	if ( $src ) {
		$meta = wp_get_attachment_metadata( $svg );
		return [ 'src' => $src, 'w' => (int) ( $meta['width'] ?? 0 ), 'h' => (int) ( $meta['height'] ?? 0 ) ];
	}
	$img = wp_get_attachment_image_src( (int) get_post_thumbnail_id( $id ), 'medium' );
	return $img ? [ 'src' => $img[0], 'w' => (int) $img[1], 'h' => (int) $img[2] ] : null;
}

/** A long wordmark and a tall crest weigh the same: the height follows the square root of the proportions. */
function log_logo_size( array $logo ): float {
	return $logo['w'] && $logo['h'] ? round( min( 1.3, max( .7, sqrt( 1.8 * $logo['h'] / $logo['w'] ) ) ), 2 ) : 1;
}

/**
 * The two inks a logo takes on night: one light grey, a bright part a little dimmer than a dark one, so a crest keeps
 * its drawing; and its own colours with the dark ink set in white. The strip and the board both print it.
 */
function log_logo_inks(): string {
	return '<svg class="screen-reader-text" aria-hidden="true" focusable="false">'
		. '<filter id="logo-grey" color-interpolation-filters="sRGB"><feColorMatrix values="0 0 0 0 .949  0 0 0 0 .957  0 0 0 0 .945  -.18 -.36 -.06 1 0"/></filter>'
		. '<filter id="logo-colour" color-interpolation-filters="sRGB"><feColorMatrix values="0 0 0 0 .949  0 0 0 0 .957  0 0 0 0 .945  -.75 -1.48 -.28 1 0" result="ink"/><feMerge><feMergeNode in="SourceGraphic"/><feMergeNode in="ink"/></feMerge></filter>'
		. '</svg>';
}

function log_logos_can(): bool {
	return current_user_can( 'edit_pages' ) && current_user_can( 'upload_files' );
}

function log_logos_url(): string {
	return admin_url( 'edit.php?post_type=log_client&page=log-logos' );
}

/* ---------- Screens ---------- */

add_action( 'admin_menu', function () {
	add_submenu_page( 'edit.php?post_type=log_client', 'לוגואים באתר', 'לוגואים באתר', 'edit_pages', 'log-logos', function () {
		echo '<div class="wrap"><h1 class="wp-heading-inline">לוגואים באתר</h1> <a class="page-title-action" href="' . esc_url( home_url( '/#clients-title' ) ) . '" target="_blank">לראות באתר</a><hr class="wp-header-end">';
		log_logo_board();
		echo '</div>';
	}, 1 ); // not 0: WordPress links a post type's own menu row wrongly when a plugin page stands first
} );

add_action( 'admin_notices', function () {
	if ( get_current_screen()?->id === 'edit-log_client' && log_logos_can() ) {
		printf( '<div class="notice notice-info"><p>להעלות, להחליף ולסדר את כל הלוגואים במסך אחד: <a href="%s">לוגואים באתר</a></p></div>', esc_url( log_logos_url() ) );
	}
} );

add_action( 'add_meta_boxes_page', function ( WP_Post $post ) {
	if ( $post->ID === (int) get_option( 'page_on_front' ) && log_logos_can() ) {
		add_meta_box( 'log-logos', 'לוגואים של לקוחות', 'log_logo_board', 'page', 'normal', 'high' );
	}
} );

add_action( 'admin_enqueue_scripts', function () {
	$screen = get_current_screen();
	$home   = $screen && $screen->id === 'page' && (int) ( $_GET['post'] ?? 0 ) === (int) get_option( 'page_on_front' );
	if ( ! $screen || ! log_logos_can() || ! ( $home || $screen->id === 'log_client_page_log-logos' ) ) {
		return;
	}
	$file = static fn( string $f ) => [ LOG_CORE_URL . "assets/admin/$f", (string) filemtime( LOG_CORE_DIR . "assets/admin/$f" ) ];
	wp_enqueue_media();
	[ $css, $v ] = $file( 'logos.css' );
	wp_enqueue_style( 'log-logos', $css, [], $v );
	[ $js, $v ] = $file( 'logos.js' );
	wp_enqueue_script( 'log-logos', $js, [ 'jquery-ui-sortable', 'media-editor' ], $v, true );
	$groups = [];
	foreach ( log_logo_groups() as $key => $name ) {
		$groups[] = [ 'key' => $key, 'name' => $name ];
	}
	wp_localize_script( 'log-logos', 'logLogos', [
		'url'    => admin_url( 'admin-ajax.php' ),
		'nonce'  => wp_create_nonce( 'log_logos' ),
		'max'    => wp_max_upload_size(),
		'groups' => $groups,
		'items'  => array_map( 'log_logo_item', log_logo_clients() ),
	] );
} );

function log_logo_board(): void {
	if ( ! log_logos_can() ) {
		echo '<p>אין לחשבון הזה הרשאה לערוך את הלוגואים.</p>';
		return;
	}
	echo log_logo_inks(); // phpcs:ignore WordPress.Security.EscapeOutput -- fixed markup
	echo '<div class="log-logos" id="log-logos-board"><noscript>הלוח צריך JavaScript.</noscript></div>';
}

/* ---------- Data ---------- */

/** @return int[] every client that isn't in the trash, in the admin's order */
function log_logo_clients(): array {
	return array_map( 'intval', get_posts( [
		'post_type'      => 'log_client',
		'post_status'    => [ 'publish', 'draft', 'pending', 'private', 'future' ],
		'posts_per_page' => -1,
		'orderby'        => 'menu_order title',
		'order'          => 'ASC',
		'fields'         => 'ids',
		'no_found_rows'  => true,
	] ) );
}

/** One client as the board draws it. */
function log_logo_item( int $id ): array {
	$logo = log_client_logo( $id );
	return [
		'id'    => $id,
		'name'  => html_entity_decode( get_post_field( 'post_title', $id ), ENT_QUOTES, 'UTF-8' ),
		'group' => log_client_group( $id ),
		'src'   => $logo['src'] ?? '',
		'size'  => $logo ? log_logo_size( $logo ) : 1,
		'on'    => $logo && get_post_status( $id ) === 'publish' && get_post_meta( $id, 'logo_approved', true ),
	];
}

/** "log-client-tidhar-2.png", "לוגו תדהר" → "tidhar", "תדהר". */
function log_logo_name_from_file( string $file ): string {
	$name = preg_replace( '/\.[a-z0-9]{2,5}$/i', '', wp_basename( $file ) );
	$name = str_replace( [ '_', '-', '+' ], ' ', $name );
	$name = preg_replace( '/\b(log client|logo|copy|final)\b|לוגו(?=\s|$)|\(\d+\)/iu', ' ', $name );
	$name = trim( preg_replace( '/\s+/u', ' ', $name ) );
	return preg_replace( '/(?<=\p{L}) \d{1,2}$/u', '', $name ); // the "2" WordPress or a browser adds to a second copy
}

function log_logo_name_key( string $name ): string {
	return mb_strtolower( preg_replace( '/[^\p{L}\p{N}]+/u', '', $name ) );
}

/** The client a file is named after: by title, or by the names the 13 first logos came with (log_client_logos()). */
function log_logo_find_client( string $name ): int {
	$key = log_logo_name_key( $name );
	if ( $key === '' ) {
		return 0;
	}
	$keys = [ $key ];
	foreach ( log_client_logos() as $row ) {
		$known = array_map( 'log_logo_name_key', [ $row[0], ...array_slice( $row, 2 ) ] );
		if ( in_array( $key, $known, true ) ) {
			$keys = array_merge( $keys, $known );
		}
	}
	foreach ( log_logo_clients() as $id ) {
		if ( in_array( log_logo_name_key( html_entity_decode( get_post_field( 'post_title', $id ), ENT_QUOTES, 'UTF-8' ) ), $keys, true ) ) {
			return $id;
		}
	}
	return 0;
}

/** A first guess at a new client's group from its name; the editor drags it elsewhere if it's wrong. */
function log_logo_guess_group( string $name ): string {
	return match ( true ) {
		(bool) preg_match( '/^(עיריי?ת|מועצה|מועצת)\s/u', $name )                    => 'authority',
		(bool) preg_match( '/^(משרד|רשות|הרשות|מי?נהל|המי?נהל|ממשלת)\s/u', $name ) => 'government',
		default                                                                      => 'developer',
	};
}

/** Puts an image on a client (0 = find it by name, or make one) and shows it on the site. Returns the client's ID. */
function log_logo_put( int $attachment, int $client, string $name, string $group ): int|WP_Error {
	$client = $client ?: log_logo_find_client( $name );
	if ( ! $client ) {
		$last   = array_map( static fn( $id ) => (int) get_post_field( 'menu_order', $id ), log_logo_clients() );
		$client = wp_insert_post( [
			'post_type'   => 'log_client',
			'post_status' => 'publish',
			'post_title'  => wp_slash( $name !== '' ? $name : 'לקוח חדש' ),
			'menu_order'  => $last ? max( $last ) + 1 : 0,
		], true );
		if ( is_wp_error( $client ) ) {
			return $client;
		}
		log_set_field( 'body_type', isset( log_logo_groups()[ $group ] ) ? $group : log_logo_guess_group( $name ), $client );
	} elseif ( ! current_user_can( 'edit_post', $client ) ) {
		return new WP_Error( 'cap', 'אין הרשאה לערוך את הלקוח הזה.' );
	}
	if ( get_post_mime_type( $attachment ) === 'image/svg+xml' ) {
		log_set_field( 'logo_svg', $attachment, $client );
	} else {
		log_set_field( 'logo_svg', '', $client ); // the vector file wins on the site, so an older one has to step aside
		set_post_thumbnail( $client, $attachment );
	}
	if ( ! get_post_meta( $attachment, '_wp_attachment_image_alt', true ) ) {
		update_post_meta( $attachment, '_wp_attachment_image_alt', wp_slash( get_post_field( 'post_title', $client ) ) );
	}
	log_logo_show( $client, true );
	return $client;
}

/** On or off the site. Saving the post itself as well lets a page cache notice. */
function log_logo_show( int $client, bool $on ): void {
	log_set_field( 'logo_approved', $on ? 1 : 0, $client );
	wp_update_post( [ 'ID' => $client ] + ( $on ? [ 'post_status' => 'publish' ] : [] ) );
}

/* ---------- Saving ---------- */

add_action( 'wp_ajax_log_logos', function () {
	check_ajax_referer( 'log_logos', 'nonce' );
	if ( ! log_logos_can() ) {
		wp_send_json_error( 'אין הרשאה.', 403 );
	}
	$client = absint( $_POST['client'] ?? 0 );
	if ( $client && ( get_post_type( $client ) !== 'log_client' || ! current_user_can( 'edit_post', $client ) ) ) {
		wp_send_json_error( 'הלקוח לא נמצא.', 404 );
	}
	$group = sanitize_key( $_POST['group'] ?? '' );

	switch ( $_POST['do'] ?? '' ) {
		case 'upload':
			if ( empty( $_FILES['file']['name'] ) ) {
				wp_send_json_error( 'הקובץ לא הגיע. ייתכן שהוא גדול מדי.', 400 );
			}
			$name = log_logo_name_from_file( sanitize_text_field( wp_unslash( $_POST['name'] ?? $_FILES['file']['name'] ) ) );
			$att  = media_handle_upload( 'file', 0, [], [ 'test_form' => false, 'mimes' => log_logo_mimes() ] );
			if ( is_wp_error( $att ) ) {
				wp_send_json_error( $att->get_error_message(), 400 );
			}
			$known = $client ?: log_logo_find_client( $name );
			$id    = log_logo_put( $att, $known, $name, $group );
			if ( is_wp_error( $id ) ) {
				wp_send_json_error( $id->get_error_message(), 400 );
			}
			wp_send_json_success( [ 'item' => log_logo_item( $id ), 'replaced' => (bool) $known ] );

		case 'attach': // from the media library
			$att = absint( $_POST['attachment'] ?? 0 );
			if ( get_post_type( $att ) !== 'attachment' || ! in_array( get_post_mime_type( $att ), log_logo_mimes(), true ) ) {
				wp_send_json_error( 'זה לא קובץ תמונה.', 400 );
			}
			$name  = log_logo_name_from_file( get_the_title( $att ) );
			$known = $client ?: log_logo_find_client( $name );
			$id    = log_logo_put( $att, $known, $name, $group );
			if ( is_wp_error( $id ) ) {
				wp_send_json_error( $id->get_error_message(), 400 );
			}
			wp_send_json_success( [ 'item' => log_logo_item( $id ), 'replaced' => (bool) $known ] );

		case 'name':
			$name = sanitize_text_field( wp_unslash( $_POST['name'] ?? '' ) );
			if ( ! $client || $name === '' ) {
				wp_send_json_error( 'השם לא יכול להיות ריק.', 400 );
			}
			wp_update_post( [ 'ID' => $client, 'post_title' => wp_slash( $name ) ] );
			wp_send_json_success( [ 'item' => log_logo_item( $client ) ] );

		case 'show':
			$items = [];
			foreach ( array_map( 'absint', (array) ( $_POST['clients'] ?? [] ) ) as $id ) {
				if ( get_post_type( $id ) === 'log_client' && current_user_can( 'edit_post', $id ) ) {
					log_logo_show( $id, ! empty( $_POST['on'] ) );
					$items[] = log_logo_item( $id );
				}
			}
			wp_send_json_success( [ 'items' => $items ] );

		case 'order': // the whole board, group by group, as it stands on the screen
			$n = 0;
			foreach ( array_keys( log_logo_groups() ) as $key ) {
				foreach ( array_map( 'absint', (array) ( $_POST['groups'][ $key ] ?? [] ) ) as $id ) {
					$n++;
					if ( get_post_type( $id ) !== 'log_client' || ! current_user_can( 'edit_post', $id ) ) {
						continue;
					}
					if ( log_client_group( $id ) !== $key ) {
						log_set_field( 'body_type', $key, $id );
					}
					if ( (int) get_post_field( 'menu_order', $id ) !== $n ) {
						wp_update_post( [ 'ID' => $id, 'menu_order' => $n ] );
					}
				}
			}
			wp_send_json_success();
	}
	wp_send_json_error( 'פעולה לא מוכרת.', 400 );
} );

/* ---------- SVG ---------- */

function log_logo_mimes(): array {
	return [ 'jpg|jpeg' => 'image/jpeg', 'png' => 'image/png', 'webp' => 'image/webp', 'gif' => 'image/gif', 'svg' => 'image/svg+xml' ];
}

/**
 * WordPress refuses SVG because a file can carry a script that runs when it is opened by its address. Editors may
 * upload one here, but only a plain drawing gets through: log_svg_fault() turns the rest away, it doesn't clean them.
 */
add_filter( 'upload_mimes', fn( array $mimes ) => current_user_can( 'edit_pages' ) ? $mimes + [ 'svg' => 'image/svg+xml' ] : $mimes );

add_filter( 'wp_check_filetype_and_ext', function ( array $data, string $file, string $filename, $mimes ): array {
	// PHP's own sniffing calls an SVG without an XML header text or HTML; what is inside is checked below.
	if ( ! $data['type'] && preg_match( '/\.svg$/i', $filename ) && wp_check_filetype( $filename, $mimes ?: null )['type'] === 'image/svg+xml' ) {
		return [ 'ext' => 'svg', 'type' => 'image/svg+xml', 'proper_filename' => false ];
	}
	return $data;
}, 10, 4 );

$log_svg_guard = function ( array $file ): array {
	if ( empty( $file['error'] ) && preg_match( '/\.svg$/i', (string) $file['name'] ) ) {
		$fault = log_svg_fault( (string) file_get_contents( $file['tmp_name'] ) );
		if ( $fault !== '' ) {
			$file['error'] = $fault;
		}
	}
	return $file;
};
add_filter( 'wp_handle_upload_prefilter', $log_svg_guard );
add_filter( 'wp_handle_sideload_prefilter', $log_svg_guard );
unset( $log_svg_guard );

/** Why this SVG can't go up, or '' when it is only a drawing. */
function log_svg_fault( string $svg ): string {
	$bad = 'קובץ ה-SVG הזה מכיל יותר מציור (קוד או קישור החוצה), ולכן לא הועלה. אפשר לייצא אותו שוב כ-SVG פשוט, או להעלות PNG.';
	if ( stripos( $svg, '<!ENTITY' ) !== false || stripos( $svg, '<?xml-stylesheet' ) !== false ) {
		return $bad;
	}
	$doc  = new DOMDocument();
	$was  = libxml_use_internal_errors( true );
	$read = $svg !== '' && $doc->loadXML( $svg, LIBXML_NONET );
	libxml_clear_errors();
	libxml_use_internal_errors( $was );
	$ns = 'http://www.w3.org/2000/svg';
	if ( ! $read || $doc->documentElement->localName !== 'svg' || $doc->documentElement->namespaceURI !== $ns ) {
		return 'הקובץ הוא לא SVG תקין. אפשר לייצא אותו שוב, או להעלות PNG.';
	}
	$allowed = [ 'svg', 'g', 'path', 'rect', 'circle', 'ellipse', 'line', 'polyline', 'polygon', 'text', 'tspan', 'textPath', 'defs', 'linearGradient', 'radialGradient', 'stop', 'clipPath', 'mask', 'pattern', 'symbol', 'use', 'image', 'title', 'desc', 'metadata', 'style', 'filter', 'switch', 'marker', 'view' ];
	foreach ( ( new DOMXPath( $doc ) )->query( '//*' ) as $el ) {
		if ( $el->namespaceURI === $ns ) {
			if ( ! in_array( $el->localName, $allowed, true ) && ! str_starts_with( $el->localName, 'fe' ) ) {
				return $bad;
			}
		} elseif ( str_contains( (string) $el->namespaceURI, 'w3.org/1999/xhtml' ) || str_contains( (string) $el->namespaceURI, 'MathML' ) ) {
			return $bad; // a drawing program's own notes (Illustrator, Inkscape) sit in other namespaces and do nothing
		}
		if ( $el->localName === 'style' && log_svg_css_reaches_out( $el->textContent ) ) {
			return $bad;
		}
		foreach ( $el->attributes as $a ) {
			$v = preg_replace( '/[\x00-\x20]+/', '', $a->value );
			if ( stripos( $a->localName, 'on' ) === 0
				|| stripos( $v, 'javascript:' ) !== false
				|| ( in_array( strtolower( $a->localName ), [ 'href', 'src' ], true ) && ! preg_match( '~^(#|data:image/(png|jpe?g|gif|webp);)~i', $v ) )
				|| log_svg_css_reaches_out( $a->value ) ) {
				return $bad;
			}
		}
	}
	return '';
}

/** CSS that loads something from elsewhere; url(#gradient) inside the file is fine. */
function log_svg_css_reaches_out( string $css ): bool {
	return (bool) preg_match( '~@import|expression\s*\(|\\\\|url\(\s*[\'"]?(?!\s*[\'"]?(#|data:image/(png|jpe?g|gif|webp);))~i', $css );
}

/** WordPress keeps no size for an SVG; the strip needs its proportions. */
add_filter( 'wp_generate_attachment_metadata', function ( $meta, int $id ) {
	if ( get_post_mime_type( $id ) !== 'image/svg+xml' ) {
		return $meta;
	}
	$svg = @simplexml_load_file( (string) get_attached_file( $id ), null, LIBXML_NONET );
	if ( ! $svg ) {
		return $meta;
	}
	$box = array_map( 'floatval', preg_split( '/[\s,]+/', trim( (string) $svg['viewBox'] ) ) );
	$w   = $box[2] ?? (float) $svg['width'];
	$h   = $box[3] ?? (float) $svg['height'];
	return $w > 0 && $h > 0 ? array_merge( (array) $meta, [ 'width' => (int) round( $w * 1000 / max( $w, $h ) ), 'height' => (int) round( $h * 1000 / max( $w, $h ) ) ] ) : $meta;
}, 10, 2 );
