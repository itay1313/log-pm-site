<?php
/**
 * 404 (spec v6 §16): a title, a sentence and the way home; the menu has the rest. Real 404 status.
 * The sheet is the opener every page has, with the error's own number drawn where a page's number stands.
 */
get_header();
get_template_part( 'template-parts/opener', null, [
	'class' => 'opener--tall not-found',
	'count' => [ 404, '' ],
	'title' => log_title( log_text( 'notfound_title', 'הכתובת הזו לא נמצאת במפה.', 'option' ) ),
	'body'  => static function () {
		?>
		<p class="opener__lede"><?php echo esc_html( log_text( 'notfound_text', 'אולי העמוד זז, אולי הקישור השתבש. אפשר להמשיך מכאן:', 'option' ) ); ?></p>
		<a class="btn btn--primary" href="<?php echo esc_url( home_url( '/' ) ); ?>">לעמוד הבית</a>
		<?php
	},
] );
get_footer();
