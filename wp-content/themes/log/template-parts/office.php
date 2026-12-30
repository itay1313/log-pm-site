<?php
/**
 * One office: name, address (opens a navigation app or a map), phone, email. A name its address already says is left out.
 * $args: an item from log_offices().
 */
$o = $args;
?>
<address class="office">
	<?php if ( ! str_contains( $o['address'], $o['name'] ) ) : ?><strong class="office__name"><?php echo esc_html( $o['name'] ); ?></strong><?php endif; ?>
	<?php // The address leads to the way there, as in the footer. ?>
	<?php if ( $o['address'] ) : ?><a class="office__address" href="<?php echo esc_url( $o['nav'] ?: 'https://www.google.com/maps/search/?api=1&query=' . rawurlencode( $o['address'] ) ); ?>" rel="noopener" target="_blank"><?php echo esc_html( $o['address'] ); ?><span class="screen-reader-text">, ניווט, נפתח בחלון חדש</span></a><?php endif; ?>
	<?php if ( $o['phone'] ) : ?><a class="office__phone" href="tel:<?php echo esc_attr( preg_replace( '/[^\d+]/', '', $o['phone'] ) ); ?>"><?php echo esc_html( $o['phone'] ); ?></a><?php endif; ?>
	<?php if ( $o['email'] ) : ?><a class="office__email" href="mailto:<?php echo esc_attr( $o['email'] ); ?>"><?php echo esc_html( $o['email'] ); ?></a><?php endif; ?>
</address>
