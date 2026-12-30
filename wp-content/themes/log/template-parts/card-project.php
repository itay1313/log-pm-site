<?php
/**
 * Project tile: the picture, the name, and one line of place and domain. Nothing else (LOG, 29.12.2026): the stage, the
 * number of homes and the rest are on the project's own page, and the filters find by them.
 * With a full page the whole card links to it; without one, the card shows what's known
 * and a small "לראות במפה" link to the project on the home map.
 * data-* attributes feed the client-side search and filters (projects.js).
 */
$id     = get_the_ID();
$page   = log_project_has_page( $id );
$domain = log_first_term( $id, 'log_domain' );
$line   = implode( ' · ', array_filter( [ log_project_place( $id, true ), $domain?->name ] ) );
$tag    = $page ? 'a' : 'div';
// How wide the picture stands: the lead of the featured ones, the others beside it, a tile in the list (a small square on a phone).
$sizes  = [ 'sizes' => match ( $args['featured'] ?? '' ) {
	'lead'  => '(max-width: 760px) 100vw, 56vw',
	'row'   => '(max-width: 760px) 100vw, 360px',
	default => '(max-width: 560px) 104px, 380px',
} ];
?>
<article class="card card--project<?php echo $page ? '' : ' card--nopage'; ?><?php echo empty( $args['featured'] ) ? '' : ' card--featured'; ?>"
	<?php echo log_project_data( $id ); // phpcs:ignore WordPress.Security.EscapeOutput -- escaped in log_project_data() ?>>
	<<?php echo $tag; ?> class="card__link"<?php echo $page ? ' href="' . esc_url( get_permalink() ) . '"' : ''; ?>>
		<figure class="card__media">
			<?php if ( has_post_thumbnail() ) : ?>
				<?php the_post_thumbnail( 'log-card', [ 'loading' => 'lazy' ] + $sizes ); ?>
			<?php else : // a real city stands in until LOG uploads this project's own picture ?>
				<?php echo log_project_standin_img( $id, [ 'loading' => 'lazy' ] + $sizes ); // phpcs:ignore WordPress.Security.EscapeOutput -- escaped in log_project_standin_img() ?>
			<?php endif; ?>
		</figure>
		<div class="card__body">
			<h3 class="card__title"><?php echo log_name( get_the_title() ); // phpcs:ignore WordPress.Security.EscapeOutput -- escaped in log_name() ?></h3>
			<?php if ( $line ) : ?><p class="card__meta"><?php echo esc_html( $line ); ?></p><?php endif; ?>
		</div>
	</<?php echo $tag; ?>>
	<?php if ( ! $page ) : ?>
		<a class="card__map" href="<?php echo esc_url( log_project_map_url( $id ) ); ?>">לראות במפה</a>
	<?php endif; ?>
</article>
