<?php
/**
 * What a link looks like when it is sent (WhatsApp, LinkedIn, mail). Yoast prints the title and the text; it has no
 * picture for a page without a featured image, and for the locked brand book its text is WordPress's own "protected
 * post" line. The pictures are 1200×630, drawn by tools/share-images.mjs.
 */

defined( 'ABSPATH' ) || exit;

/** The picture for the page being shown: [ url, alt ], or null when the file isn't there. */
function log_share_image(): ?array {
	$book = is_page( LOG_BRAND_BOOK_SLUG );
	$file = '/assets/brand/share-' . ( $book ? 'book' : 'site' ) . '.jpg';
	$path = get_template_directory() . $file;
	return is_file( $path ) ? [ get_template_directory_uri() . $file . '?v=' . filemtime( $path ), $book ? 'ספר המותג של לוג' : 'לוג ניהול פרויקטים' ] : null;
}

function log_share_image_tags(): string {
	$image = log_share_image();
	return $image ? sprintf(
		'<meta property="og:image" content="%s" />' . "\n\t" . '<meta property="og:image:width" content="1200" />' . "\n\t" . '<meta property="og:image:height" content="630" />' . "\n\t" . '<meta property="og:image:alt" content="%s" />',
		esc_url( $image[0] ),
		esc_attr( $image[1] )
	) : '';
}

add_filter( 'wpseo_opengraph_desc', fn( $text ) => is_page( LOG_BRAND_BOOK_SLUG ) ? 'השפה העיצובית של לוג: הרעיון, הלוגו, הצבע, הטיפוגרפיה והקו הדק.' : $text );

// Only where Yoast has no picture of its own, so a project's or an article's featured image still wins.
add_filter( 'wpseo_frontend_presenters', function ( $presenters ) {
	if ( class_exists( '\Yoast\WP\SEO\Presenters\Abstract_Indexable_Presenter' ) ) {
		$presenters[] = new class() extends \Yoast\WP\SEO\Presenters\Abstract_Indexable_Presenter {
			public function present() { return empty( $this->presentation->open_graph_images ) ? log_share_image_tags() : ''; }
			public function get() { return ''; }
		};
	}
	return $presenters;
} );

// Without Yoast (a local WordPress) the picture is printed all the same.
add_action( 'wp_head', function () {
	if ( ! defined( 'WPSEO_VERSION' ) ) {
		echo log_share_image_tags() . "\n"; // phpcs:ignore WordPress.Security.EscapeOutput -- escaped in log_share_image_tags()
	}
} );
