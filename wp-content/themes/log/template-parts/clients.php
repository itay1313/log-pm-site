<?php
/**
 * Client and partner logos (spec v6 §7, §12): only those with written approval. One slim running strip beside the
 * title, held on hover. Government bodies come first, then local authorities, then developers; inside a group the
 * admin's own order counts. The list is printed twice so the loop is seamless; the copy is hidden from screen
 * readers. Reduced motion gets a still, wrapped row.
 *
 * $args['night']: the strip stands on night. A logo there is light grey; pointed at, it takes its own colours, with
 * only its dark ink set in the legend's white so nothing sinks into the ground (the two filters below).
 */
$clients = new WP_Query( [
	'post_type'      => 'log_client',
	'posts_per_page' => -1,
	'orderby'        => 'menu_order title',
	'order'          => 'ASC',
	'meta_key'       => 'logo_approved',
	'meta_value'     => '1',
	'no_found_rows'  => true,
] );
$night = ! empty( $args['night'] );
$rank  = array_flip( [ 'government', 'authority', 'developer', 'other' ] );
$logos = [];
while ( $clients->have_posts() ) {
	$clients->the_post();
	$svg   = log_field( 'logo_svg', get_the_ID() );
	$thumb = $svg ? null : wp_get_attachment_image_src( (int) get_post_thumbnail_id(), 'medium' );
	$src   = $svg['url'] ?? $thumb[0] ?? '';
	if ( ! $src ) { continue; }
	$w = (int) ( $svg['width'] ?? $thumb[1] ?? 0 );
	$h = (int) ( $svg['height'] ?? $thumb[2] ?? 0 );
	$logos[] = [
		'src'  => $src,
		'name' => get_the_title(),
		'rank' => $rank[ log_field( 'body_type', get_the_ID() ) ?: 'other' ] ?? 3,
		// A long wordmark and a tall crest weigh the same: the height follows the square root of the proportions.
		'size' => $w && $h ? round( min( 1.3, max( .7, sqrt( 1.8 * $h / $w ) ) ), 2 ) : 1,
	];
}
wp_reset_postdata();
usort( $logos, static fn( array $a, array $b ): int => $a['rank'] <=> $b['rank'] ); // stable: equals keep the admin's order
if ( ! $logos ) : if ( ! log_show_empty() ) { return; } ?>
	<p class="placeholder">כאן ירוצו לוגואים של לקוחות. מוצגים רק לקוחות עם לוגו שסומנו "אישור שימוש בלוגו".</p>
	<?php return;
endif;
?>
<div class="logo-run<?php echo $night ? ' logo-run--night' : ''; ?>" style="--count: <?php echo (int) count( $logos ); ?>">
	<?php if ( $night ) : // two inks for night: one light grey, a bright part a little dimmer than a dark one, so a crest keeps its drawing; and its own colours with the dark ink set in white ?>
		<svg class="screen-reader-text" aria-hidden="true" focusable="false">
			<filter id="logo-grey" color-interpolation-filters="sRGB"><feColorMatrix values="0 0 0 0 .949  0 0 0 0 .957  0 0 0 0 .945  -.18 -.36 -.06 1 0"/></filter>
			<filter id="logo-colour" color-interpolation-filters="sRGB"><feColorMatrix values="0 0 0 0 .949  0 0 0 0 .957  0 0 0 0 .945  -.75 -1.48 -.28 1 0" result="ink"/><feMerge><feMergeNode in="SourceGraphic"/><feMergeNode in="ink"/></feMerge></filter>
		</svg>
	<?php endif; ?>
	<div class="logo-run__track">
		<?php for ( $copy = 0; $copy < 2; $copy++ ) : ?>
			<ul class="logo-run__list"<?php echo $copy ? ' aria-hidden="true"' : ''; ?>>
				<?php foreach ( $logos as $logo ) : ?>
					<li style="--size: <?php echo esc_attr( $logo['size'] ); ?>"><img src="<?php echo esc_url( $logo['src'] ); ?>" alt="<?php echo $copy ? '' : esc_attr( $logo['name'] ); ?>" loading="lazy" decoding="async"><?php if ( $night ) : ?><img class="logo-run__colour" src="<?php echo esc_url( $logo['src'] ); ?>" alt="" loading="lazy" decoding="async"><?php endif; ?></li>
				<?php endforeach; ?>
			</ul>
		<?php endfor; ?>
	</div>
</div>
