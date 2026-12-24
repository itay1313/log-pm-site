<?php
/**
 * LOG's two networks as icons in the book's thin line, each a 44px target. Used on the contact page, in the footer and
 * on the careers page. A network without an address in LOG's settings is left out.
 */
$networks = array_filter( [
	'linkedin'  => [ 'LinkedIn', log_option( 'linkedin' ), '<rect x="7" y="7" width="34" height="34" rx="8"/><path d="M16 21v13M23 34V21m0 6.5a5 5 0 0 1 10 0V34"/><path d="M16 14.5v.1" class="social__dot"/>' ],
	'instagram' => [ 'Instagram', log_option( 'instagram' ), '<rect x="7" y="7" width="34" height="34" rx="10"/><circle cx="24" cy="24" r="8"/><path d="M33.5 14.5v.1" class="social__dot"/>' ],
], static fn( $n ) => ! empty( $n[1] ) );
if ( ! $networks ) {
	return;
}
?>
<ul class="social">
	<?php foreach ( $networks as [ $label, $url, $drawing ] ) : ?>
		<li><a href="<?php echo esc_url( $url ); ?>" rel="noopener" target="_blank" aria-label="<?php echo esc_attr( $label . ', נפתח בחלון חדש' ); ?>"><svg viewBox="0 0 48 48" aria-hidden="true" focusable="false"><?php echo $drawing; // phpcs:ignore WordPress.Security.EscapeOutput -- fixed markup above ?></svg></a></li>
	<?php endforeach; ?>
</ul>
