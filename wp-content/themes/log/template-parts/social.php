<?php
/**
 * LOG's networks as icons in the book's thin line, each a 44px target. Used on the contact page, in the footer and
 * on the careers page. A network without an address in LOG's settings is left out; Facebook's stands in from LOG's
 * current site until the settings are saved once.
 */
$networks = array_filter( [
	'linkedin'  => [ 'LinkedIn', log_option( 'linkedin' ), '<rect x="7" y="7" width="34" height="34" rx="8"/><path d="M16 21v13M23 34V21m0 6.5a5 5 0 0 1 10 0V34"/><path d="M16 14.5v.1" class="social__dot"/>' ],
	'instagram' => [ 'Instagram', log_option( 'instagram' ), '<rect x="7" y="7" width="34" height="34" rx="10"/><circle cx="24" cy="24" r="8"/><path d="M33.5 14.5v.1" class="social__dot"/>' ],
	'facebook'  => [ 'Facebook', get_option( 'options_facebook', 'https://www.facebook.com/profile.php?id=61576766031612' ), '<rect x="7" y="7" width="34" height="34" rx="10"/><path d="M25.5 41V22.5a5 5 0 0 1 5-5H32M20 27h11"/>' ],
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
