<?php
/**
 * The page opener, as LOG drew it (29.12.2026): one thin line crosses the window and one dot stands on it. The title fills the
 * page's two thirds above the line; what the page counts stands beside it, a figure over the line and its word under it, both
 * as wide as the last third and so quiet that they are ground and not text. Nothing else: no second dot, no second figure.
 * A page that counts nothing has the title, the line and the dot.
 *
 * $args:
 *   title   the h1's words (HTML is stripped: they are set to the measure in inc/ink.php)
 *   name    true for the name of a project, a job or an article: two lines at most
 *   count   [ 94, 'פרויקטים' ]: the figure and its word
 *   kicker  callable: what stands over the title (the way back)
 *   body    callable: what stands under the line (a lede, tags, actions)
 *   media   callable: the place behind the sheet (a project's photograph)
 *   class   opener--compact (one item of a list, a search, a plain page)
 *   tag     header (default) or div, when the opener sits inside a header of its own
 */
$tag    = ( $args['tag'] ?? 'header' ) === 'div' ? 'div' : 'header';
$call   = static function ( string $key ) use ( $args ): string {
	if ( empty( $args[ $key ] ) || ! is_callable( $args[ $key ] ) ) {
		return '';
	}
	ob_start();
	$args[ $key ]();
	return trim( ob_get_clean() );
};
$kicker = $call( 'kicker' );
$body   = $call( 'body' );
$media  = $call( 'media' );
$title  = html_entity_decode( wp_strip_all_tags( (string) ( $args['title'] ?? '' ) ), ENT_QUOTES, 'UTF-8' );
[ $lines, $measure ] = log_set_title( $title, ! empty( $args['name'] ), ! empty( $args['full'] ) );

$count  = $args['count'] ?? null;
$figure = $word = '';
if ( $count ) {
	$figure = sprintf( '%02d', $count[0] ); // a count is always two digits (the book)
	$word   = (string) ( $count[1] ?? '' );
	$line   = trim( $figure . ' ' . $word );
	$set    = static fn( string $t ): string => vsprintf( '--ink-w:%s;--air:%s', array_map( static fn( $x ) => round( $x, 3 ), array_slice( log_ink( $t ), 0, 2 ) ) );
}
$class = trim( 'opener ' . ( $media ? 'opener--place ' : '' ) . ( $count ? '' : 'opener--alone ' ) . ( $args['class'] ?? '' ) );
?>
<<?php echo $tag; ?> class="<?php echo esc_attr( $class ); ?>">
	<?php if ( $media ) : ?><div class="opener__place"><?php echo $media; // phpcs:ignore WordPress.Security.EscapeOutput -- printed by the template's own callable ?></div><?php endif; ?>
	<div class="opener__top container">
		<?php if ( $count ) : ?><p class="opener__n" aria-hidden="true" style="<?php echo esc_attr( $set( $figure ) ); ?>"><?php echo esc_html( $figure ); ?></p><?php endif; ?>
		<?php if ( $kicker ) : ?><div class="opener__kicker"><?php echo $kicker; // phpcs:ignore WordPress.Security.EscapeOutput ?></div><?php endif; ?>
		<?php if ( $count ) : // a narrow window sets both in one line over the title ?><p class="opener__count" aria-hidden="true" style="--ink-w:<?php echo esc_attr( round( log_ink( $line )[0], 3 ) ); ?>"><?php echo esc_html( $line ); ?></p><?php endif; ?>
		<h1 class="opener__title" style="<?php echo esc_attr( $measure ); ?>"><?php echo $lines; // phpcs:ignore WordPress.Security.EscapeOutput -- escaped in log_set_title() ?></h1>
		<?php if ( $count ) : ?><p class="screen-reader-text"><?php echo esc_html( number_format_i18n( $count[0] ) . ' ' . $word ); ?></p><?php endif; ?>
	</div>
	<div class="opener__band container">
		<span class="opener__cross" aria-hidden="true"><i class="opener__h"></i><i class="opener__v"></i><i class="opener__dot"></i></span>
		<div class="opener__text"><?php echo $body; // phpcs:ignore WordPress.Security.EscapeOutput ?></div>
		<?php if ( $word !== '' ) : ?><p class="opener__word" aria-hidden="true" style="<?php echo esc_attr( $set( $word ) ); ?>"><?php echo esc_html( $word ); ?></p><?php endif; ?>
	</div>
</<?php echo $tag; ?>>
