<?php
/**
 * One step of the control company's method, drawn with the same twenty-eight dots every time: records as they come in,
 * the same records in order, what they show once they are counted, and the finding that goes back. The dot that is stuck
 * is one of them all along; it turns orange when it is found, the one orange dot in the row, and leads the last line.
 * Each dot keeps its place in the list, so src/control/method.js can bring it from the step before to this one.
 * A drawing, not data. $args['step']: 0 to 3.
 */
$step = max( 0, min( 3, (int) ( $args['step'] ?? 0 ) ) );
$w    = 256;
$h    = 150;
$r    = 3.6;
$gap  = ( $w - 2 * $r ) / 6; // seven places from edge to edge: every step is as wide as the next
$top  = ( $h - 3 * $gap ) / 2;
$foot = $h - $top;
$dots = [];
for ( $i = 0; $i < 28; $i++ ) {
	$cell = ( $i * 11 + 4 ) % 28; // its place in the grid, seven by four from the start side
	switch ( $step ) {
		case 0: // as they come in: no order, no one size
			$noise  = static fn( int $k ): float => fmod( abs( sin( ( $i + 1 ) * 12.9898 + $k * 78.233 ) ) * 43758.5453, 1 );
			$dots[] = [ $w - $r - ( $i % 7 ) * $gap + ( $noise( 1 ) - .5 ) * 30 * ( $i % 7 && $i % 7 < 6 ? 1 : 0 ), $top + intdiv( $i, 7 ) * $gap + ( $noise( 2 ) - .5 ) * 34, 1.8 + 3 * $noise( 3 ), .4 + .5 * $noise( 4 ) ];
			break;
		case 1: // checked, completed, one form
			$dots[] = [ $w - $r - ( $cell % 7 ) * $gap, $top + intdiv( $cell, 7 ) * $gap, $r, .92 ];
			break;
		case 2: // counted: most rows grow, one stays behind
			$left = $cell;
			foreach ( [ 1, 3, 4, 6, 2, 5, 7 ] as $c => $height ) {
				if ( $left < $height ) {
					break;
				}
				$left -= $height;
			}
			$dots[] = [ $w - $r - $c * $gap, $foot - $left * ( $foot - $top ) / 6, $r, .92 ];
			break;
		default: // one line out, the finding first
			$place  = ( $cell - 15 + 28 ) % 28;
			$dots[] = [ $place ? 14 + ( $place - 1 ) * ( $w - 16.4 ) / 26 : 5, $h / 2, 2.4, .92 ];
	}
}
$found = 1; // the last dot of the short row (cell 15)
if ( $step > 1 ) {
	$dots[ $found ][2] = 5;
	$dots[ $found ][3] = 1;
}
?>
<svg class="method__figure" viewBox="0 0 <?php echo (int) $w; ?> <?php echo (int) $h; ?>" aria-hidden="true" focusable="false" data-method-figure>
	<?php foreach ( $dots as $i => [ $x, $y, $r, $a ] ) : ?><circle<?php echo 2 === $step && $i === $found ? ' class="is-found"' : ''; ?> cx="<?php echo round( $x, 1 ); ?>" cy="<?php echo round( $y, 1 ); ?>" r="<?php echo round( $r, 1 ); ?>" opacity="<?php echo round( $a, 2 ); ?>"/><?php endforeach; ?>
</svg>
