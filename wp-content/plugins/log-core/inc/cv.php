<?php
/**
 * Candidates' CVs: where they are kept, and who may open them.
 *
 * uPress serves uploads through nginx, which never reads .htaccess, so a "deny" file protects nothing there. It does
 * refuse any address with a folder that starts with a dot, and Apache is covered by the .htaccess. So the CVs live in
 * uploads/cv/.private/, where no address opens them, and WordPress hands them to signed-in editors only:
 * wp-admin/admin-post.php?action=log_cv&id={attachment}.
 */

defined( 'ABSPATH' ) || exit;

const LOG_CV_DIR = 'cv/.private';

/** upload_dir while a CV is being saved (forms.php). */
function log_cv_upload_dir( array $dir ): array {
	$dir['subdir'] = '/' . LOG_CV_DIR . $dir['subdir'];
	$dir['path']   = $dir['basedir'] . $dir['subdir'];
	$dir['url']    = $dir['baseurl'] . $dir['subdir'];
	return $dir;
}

function log_cv_is( int $attachment ): bool {
	return str_starts_with( (string) get_post_meta( $attachment, '_wp_attached_file', true ), 'cv/' );
}

/** The one address that opens a CV. */
function log_cv_url( int $attachment ): string {
	return add_query_arg( [ 'action' => 'log_cv', 'id' => $attachment ], admin_url( 'admin-post.php' ) );
}

// The media library links to the same address, since the file's own opens nothing.
add_filter( 'wp_get_attachment_url', fn( $url, $id ) => log_cv_is( (int) $id ) ? log_cv_url( (int) $id ) : $url, 10, 2 );

add_action( 'admin_post_nopriv_log_cv', 'auth_redirect' );
add_action( 'admin_post_log_cv', function () {
	// The same people who can open the leads: an editor or an administrator.
	if ( ! current_user_can( 'edit_others_posts' ) ) {
		wp_die( 'אין לך הרשאה לפתוח קורות חיים.', '', [ 'response' => 403 ] );
	}
	$id   = absint( $_GET['id'] ?? 0 );
	$file = $id && log_cv_is( $id ) ? realpath( (string) get_attached_file( $id ) ) : false;
	$root = realpath( wp_upload_dir()['basedir'] . '/cv' );
	if ( ! $file || ! $root || ! str_starts_with( $file, $root . DIRECTORY_SEPARATOR ) || ! is_file( $file ) ) {
		wp_die( 'הקובץ לא נמצא.', '', [ 'response' => 404 ] );
	}
	$ext  = strtolower( pathinfo( $file, PATHINFO_EXTENSION ) );
	$data = (array) get_post_meta( (int) wp_get_post_parent_id( $id ), '_lead_data', true );
	$name = trim( 'קורות חיים ' . preg_replace( '/[^\p{L}\p{N} .\'-]+/u', ' ', (string) ( $data['name'] ?? '' ) ) );
	while ( ob_get_level() ) {
		ob_end_clean();
	}
	nocache_headers();
	header( 'Content-Type: ' . ( get_post_mime_type( $id ) ?: 'application/octet-stream' ) );
	header( 'Content-Disposition: attachment; filename="cv-' . $id . '.' . $ext . '"; filename*=UTF-8\'\'' . rawurlencode( "$name.$ext" ) );
	header( 'X-Content-Type-Options: nosniff' );
	header( 'Content-Length: ' . filesize( $file ) );
	readfile( $file );
	exit;
} );

/**
 * The folder and its guards, and a one-time move of the CVs that were saved straight under uploads/cv/.
 * Nothing is deleted or overwritten; if a file can't be moved it stays where it was and the move is tried again.
 */
add_action( 'init', function () {
	$root = wp_upload_dir( null, false )['basedir'] . '/cv';
	$new  = wp_upload_dir( null, false )['basedir'] . '/' . LOG_CV_DIR;
	if ( ! is_dir( $new ) ) {
		wp_mkdir_p( $new );
	}
	foreach ( [ "$root/.htaccess" => "Require all denied\n", "$root/index.html" => '', "$new/index.html" => '' ] as $file => $text ) {
		if ( ! file_exists( $file ) ) {
			file_put_contents( $file, $text );
		}
	}
	if ( get_option( 'log_cv_moved' ) || get_transient( 'log_cv_moving' ) ) {
		return;
	}
	set_transient( 'log_cv_moving', 1, 5 * MINUTE_IN_SECONDS );
	if ( log_cv_move_old( $root, $new ) ) {
		update_option( 'log_cv_moved', 1 );
		delete_transient( 'log_cv_moving' );
	}
} );

/** True when no CV is left outside the private folder, on disk or in the database. */
function log_cv_move_old( string $root, string $new ): bool {
	$done  = true;
	$files = new RecursiveIteratorIterator( new RecursiveDirectoryIterator( $root, FilesystemIterator::SKIP_DOTS ) );
	foreach ( iterator_to_array( $files, false ) as $f ) {
		$rel = str_replace( '\\', '/', substr( $f->getPathname(), strlen( $root ) + 1 ) );
		if ( ! $f->isFile() || str_starts_with( $rel, '.' ) || $rel === 'index.html' ) {
			continue; // the guards, and what is already inside
		}
		$to = "$new/$rel";
		wp_mkdir_p( dirname( $to ) );
		if ( file_exists( $to ) || ! rename( $f->getPathname(), $to ) ) {
			$done = false;
		}
	}
	$old = get_posts( [
		'post_type'      => 'attachment',
		'post_status'    => [ 'private', 'inherit', 'publish', 'trash' ],
		'posts_per_page' => -1,
		'fields'         => 'ids',
		'meta_query'     => [ [ 'key' => '_wp_attached_file', 'value' => '^cv/[^.]', 'compare' => 'REGEXP' ] ],
	] );
	foreach ( $old as $id ) {
		$rel = LOG_CV_DIR . substr( (string) get_post_meta( $id, '_wp_attached_file', true ), 2 );
		if ( is_file( dirname( $root ) . "/$rel" ) ) {
			update_post_meta( $id, '_wp_attached_file', $rel );
		} elseif ( is_file( dirname( $root ) . '/cv' . substr( $rel, strlen( LOG_CV_DIR ) ) ) ) {
			$done = false; // still in the old place
		}
	}
	return $done;
}
