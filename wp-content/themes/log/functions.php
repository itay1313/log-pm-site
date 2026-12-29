<?php
/**
 * LOG theme bootstrap.
 */

defined( 'ABSPATH' ) || exit;

define( 'LOG_THEME_VERSION', '0.1.0' );
define( 'LOG_THEME_DIR', get_template_directory() );
define( 'LOG_THEME_URI', get_template_directory_uri() );

require LOG_THEME_DIR . '/inc/setup.php';
require LOG_THEME_DIR . '/inc/assets.php';
require LOG_THEME_DIR . '/inc/ink.php';
require LOG_THEME_DIR . '/inc/helpers.php';
require LOG_THEME_DIR . '/inc/brand.php';
require LOG_THEME_DIR . '/inc/lines.php';
require LOG_THEME_DIR . '/inc/roundabout.php';
require LOG_THEME_DIR . '/inc/icons.php';
require LOG_THEME_DIR . '/inc/city.php';
require LOG_THEME_DIR . '/inc/planned-city.php';
require LOG_THEME_DIR . '/inc/cleanup.php';
require LOG_THEME_DIR . '/inc/brand-book.php';
