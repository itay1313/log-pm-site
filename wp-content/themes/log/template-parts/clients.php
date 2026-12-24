<?php
/**
 * Client and partner logos (spec v6 §7, §12): only those with written approval. One slim running strip beside the
 * title, held on hover. Government bodies come first, then local authorities, then developers; inside a group the
 * admin's own order counts (the logo board, log-core/inc/logos.php). The list is printed twice so the loop is
 * seamless; the copy is hidden from screen readers. Reduced motion gets a still, wrapped row.
 *
 * $args['night']: the strip stands on night. A logo there is light grey; pointed at, it takes its own colours, with
 * only its dark ink set in the legend's white so nothing sinks into the ground (log_logo_inks()).
 */
$clients = get_posts( [
	'post_type'      => 'log_client',
	'posts_per_page' => -1,
	'orderby'        => 'menu_order title',
	'order'          => 'ASC',
	'meta_key'       => 'logo_approved',
	'meta_value'     => '1',
	'no_found_rows'  => true,
] );
$night = ! empty( $args['night'] );
$rank  = array_flip( array_keys( log_logo_groups() ) );
$logos = [];
foreach ( $clients as $client ) {
	$logo = log_client_logo( $client->ID );
	if ( ! $logo ) { continue; }
	$logos[] = [
		'src'  => $logo['src'],
		'name' => get_the_title( $client ),
		'rank' => $rank[ log_client_group( $client->ID ) ],
		'size' => log_logo_size( $logo ),
	];
}
usort( $logos, static fn( array $a, array $b ): int => $a['rank'] <=> $b['rank'] ); // stable: equals keep the admin's order
if ( ! $logos ) : if ( ! log_show_empty() ) { return; } ?>
	<p class="placeholder">כאן ירוצו לוגואים של לקוחות. <a href="<?php echo esc_url( log_logos_url() ); ?>">להעלאת לוגואים</a></p>
	<?php return;
endif;
?>
<div class="logo-run<?php echo $night ? ' logo-run--night' : ''; ?>" style="--count: <?php echo (int) count( $logos ); ?>">
	<?php if ( $night ) { echo log_logo_inks(); } // phpcs:ignore WordPress.Security.EscapeOutput -- fixed markup ?>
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
