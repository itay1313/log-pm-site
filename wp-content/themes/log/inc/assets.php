<?php
/**
 * Asset loading through the Vite manifest. In dev (`npm run dev`) assets come from
 * the Vite server when LOG_VITE_DEV is defined in wp-config.php.
 */

defined( 'ABSPATH' ) || exit;

function log_vite_manifest(): array {
	static $manifest = null;
	if ( $manifest === null ) {
		$file     = LOG_THEME_DIR . '/assets/dist/.vite/manifest.json';
		$manifest = file_exists( $file ) ? (array) json_decode( file_get_contents( $file ), true ) : [];
	}
	return $manifest;
}

/**
 * Enqueue one Vite entry: its CSS and its JS as a module. From the dev server when LOG_VITE_DEV is set,
 * from the built manifest otherwise. $handle names the script (log-<handle>) and its styles (log-<handle>-style-N).
 */
function log_vite_entry( string $src, string $handle ): void {
	if ( defined( 'LOG_VITE_DEV' ) && LOG_VITE_DEV ) {
		$dev = rtrim( LOG_VITE_DEV, '/' );
		wp_enqueue_script( 'vite-client', "$dev/@vite/client", [], null );
		wp_enqueue_script( "log-$handle", "$dev/$src", [], null );
		log_vite_module( "log-$handle" );
		return;
	}

	$entry = log_vite_manifest()[ $src ] ?? null;
	if ( ! $entry ) {
		return;
	}
	foreach ( $entry['css'] ?? [] as $i => $css ) {
		wp_enqueue_style( "log-$handle-style-$i", LOG_THEME_URI . '/assets/dist/' . $css, [], null );
	}
	wp_enqueue_script( "log-$handle", LOG_THEME_URI . '/assets/dist/' . $entry['file'], [], null, [ 'strategy' => 'defer' ] );
	log_vite_module( "log-$handle" );
}

/** Script handles that load as ES modules. Called with a handle to add it, without to read the list. */
function log_vite_module( string $handle = '' ): array {
	static $handles = [ 'vite-client' ];
	if ( $handle !== '' && ! in_array( $handle, $handles, true ) ) {
		$handles[] = $handle;
	}
	return $handles;
}

/** The brand book at /brand is its own world: its own entry, none of the site's JS or CSS. */
function log_is_brand_book(): bool {
	return is_page( 'brand' );
}

add_action( 'wp_enqueue_scripts', function () {
	if ( log_is_brand_book() ) {
		log_vite_entry( 'src/brand/main.js', 'brand' );
	} else {
		log_vite_entry( 'src/main.js', 'main' );
	}
} );

/**
 * Preload the Hebrew files of the two families every first screen sets: Rubik (the headline, whose reveal waits
 * for its font) and Assistant (labels, buttons, text), and Assistant's figures and punctuation, which every page writes.
 * All are variable, so one file covers every weight. Without this the browser finds them only after the CSS arrives.
 */
add_action( 'wp_head', function () {
	if ( defined( 'LOG_VITE_DEV' ) && LOG_VITE_DEV ) {
		return;
	}
	$m = log_vite_manifest();
	$fonts = [ 'assets/fonts/rubik-hebrew.woff2', 'assets/fonts/assistant-hebrew.woff2', 'assets/fonts/assistant-core.woff2' ];
	foreach ( $fonts as $font ) {
		if ( ! empty( $m[ $font ]['file'] ) ) {
			printf( '<link rel="preload" href="%s" as="font" type="font/woff2" crossorigin>' . "\n", esc_url( LOG_THEME_URI . '/assets/dist/' . $m[ $font ]['file'] ) );
		}
	}
}, 2 );

/** The built files a source module needs before it can run: its own and everything it imports. */
function log_vite_graph( string $src, array &$files = [] ): array {
	$chunk = log_vite_manifest()[ $src ] ?? null;
	if ( $chunk && ! isset( $files[ $src ] ) ) {
		$files[ $src ] = $chunk['file'];
		foreach ( $chunk['imports'] ?? [] as $import ) {
			log_vite_graph( $import, $files );
		}
	}
	return $files;
}

/**
 * The page's opening waits for its scripts, and main.js asks for them only once it has arrived and run. Naming them in
 * the head brings them with it: the headline rises one round trip sooner. Reduced motion never loads them. The map's
 * own files are large and wait behind the opening, so they are left to hero.js: named here they slowed the first paint.
 */
add_action( 'wp_head', function () {
	if ( log_is_brand_book() || ( defined( 'LOG_VITE_DEV' ) && LOG_VITE_DEV ) ) {
		return;
	}
	$first = log_vite_graph( 'src/motion.js' );
	if ( is_front_page() ) {
		echo '<link rel="preconnect" href="https://tiles.openfreemap.org" crossorigin>' . "\n"; // the map's own tiles
		log_vite_graph( 'src/hero.js', $first );
	} elseif ( is_post_type_archive( 'log_project' ) ) {
		log_vite_graph( 'src/projects.js', $first );
	}
	unset( $first['src/main.js'] ); // it has its own tag
	foreach ( $first as $file ) {
		printf( '<link rel="modulepreload" href="%s" media="(prefers-reduced-motion: no-preference)">' . "\n", esc_url( LOG_THEME_URI . '/assets/dist/' . $file ) );
	}
}, 3 );

add_filter( 'script_tag_attributes', fn( $attrs ) => $attrs );
add_filter( 'wp_script_attributes', function ( array $attrs ) {
	$modules = array_map( fn( $h ) => "$h-js", log_vite_module() );
	if ( in_array( $attrs['id'] ?? '', $modules, true ) ) {
		$attrs['type'] = 'module';
	}
	return $attrs;
} );

/**
 * Small inline config the JS reads: REST base, measurement id.
 */
add_action( 'wp_head', function () {
	if ( log_is_brand_book() ) {
		return;
	}
	$config = [
		'rest'   => esc_url_raw( rest_url( 'log/v1/' ) ),
		// GA4 measurement id; loaded only after cookie consent (consent.js).
		'ga'     => function_exists( 'log_option' ) ? (string) log_option( 'ga_id', '' ) : '',
	];
	echo '<script>window.LOG=' . wp_json_encode( $config ) . ';</script>' . "\n";
}, 5 );
