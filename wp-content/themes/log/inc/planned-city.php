<?php
/**
 * The planned city: one calm drawing beside the practice areas on the home page (front-page.php, src/home/areas.js). The
 * brand book's city (inc/city.php) with everything but its line taken away: a town in the thin line, and in it one plan
 * for each practice area. A plan's boundary is a whole line, never dashes: that is how
 * planners draw it (LOG, 28.12.2026). areas.js draws it again on a canvas and moves a camera over it with the scroll; this
 * SVG is what stands there without motion or without the script.
 *
 * It is made up, from a seed, so it is the same town on every load, and it says nothing about a real place: it is hidden
 * from screen readers. Styled in src/styles/areas.css.
 */

defined( 'ABSPATH' ) || exit;

function log_planned_city(): string {
	[ $w, $h ]              = [ 1080, 760 ];
	[ $cols, $rows ]        = [ 11, 10 ];
	[ $block, $street ]     = [ 84, 20 ];  // metres
	[ $ca, $sa, $k, $s ]    = [ cos( deg2rad( 33 ) ), sin( deg2rad( 33 ) ), 0.54, 0.74 ]; // the grid's turn, how flat it lies, pixels to a metre
	$pitch                  = $block + $street;
	[ $mx, $my ]            = [ ( $cols * $pitch - $street ) / 2, ( $rows * $pitch - $street ) / 2 ];

	$state = 90417;
	$rnd   = static function () use ( &$state ): float {
		$state = ( $state * 1664525 + 1013904223 ) % 4294967296;
		return $state / 4294967296;
	};
	$pt = static function ( float $x, float $y, float $z = 0 ) use ( $mx, $my, $ca, $sa, $k, $s, $w, $h ): string {
		$x -= $mx;
		$y -= $my;
		return round( $w * 0.5 + ( $x * $ca - $y * $sa ) * $s, 1 ) . ' ' . round( $h * 0.56 + ( ( $x * $sa + $y * $ca ) * $k - $z * 0.84 ) * $s, 1 );
	};
	$line   = static fn( string ...$p ): string => 'M' . implode( 'L', $p );
	$corner = static fn( float $c, float $r ): array => [ $c * $pitch - $street / 2, $r * $pitch - $street / 2 ]; // the middle of a crossing
	$ring   = static fn( array $p ): string => $line( ...array_map( static fn( $q ) => $pt( ...$corner( ...$q ) ), $p ) ) . 'Z';

	// Where each practice area has its plan, by the blocks it takes: [from column, from row, to column, to row].
	$plans = [
		'urban-renewal'  => [ 4, 4, 7, 7 ],
		'detailed-plans' => [ 8, 2, 10, 4 ],
		'open-spaces'    => [ 3, 1, 6, 3 ],
		'rural-arab'     => [ 0, 6, 3, 9 ],
	];
	$at = static function ( int $c, int $r ) use ( $plans ): string {
		foreach ( $plans as $key => [ $c0, $r0, $c1, $r1 ] ) {
			if ( $c >= $c0 && $c < $c1 && $r >= $r0 && $r < $r1 ) {
				return $key;
			}
		}
		return '';
	};

	// ---------------------------------------------------------------- the ground: streets that run to the edge
	$far   = 40 * $pitch;
	$roads = '';
	for ( $c = 0; $c <= $cols; $c++ ) {
		$roads .= $line( $pt( $corner( $c, 0 )[0], -$far ), $pt( $corner( $c, 0 )[0], $far ) );
	}
	for ( $r = 0; $r <= $rows; $r++ ) {
		$roads .= $line( $pt( -$far, $corner( 0, $r )[1] ), $pt( $far, $corner( 0, $r )[1] ) );
	}

	// ---------------------------------------------------------------- what stands on it: [depth, area, markup]
	$floor  = 4.6;
	$things = [];
	$house  = static function ( float $x0, float $y0, float $x1, float $y1, int $floors, string $area = '' ) use ( &$things, $pt, $line, $floor, $sa, $ca ): void {
		$z     = $floors * $floor;
		$front = [ $pt( $x0, $y1, $z ), $pt( $x1, $y1, $z ), $pt( $x1, $y0, $z ) ];
		$d     = $line( $pt( $x0, $y1 ), $front[0], $pt( $x0, $y0, $z ), $front[2], $pt( $x1, $y0 ), $pt( $x1, $y1 ) ) . 'Z' . $line( ...array_reverse( $front ) ) . $line( $front[1], $pt( $x1, $y1 ) );
		// The roof's front edge runs the way the outline does: the other way round it cut a hole in the roof, and the houses behind showed through.
		$steps = '';
		for ( $i = 1; $area && $i < $floors; $i++ ) { // a plan counts its storeys; the town around it doesn't
			$steps .= $line( $pt( $x0, $y1, $i * $floor ), $pt( $x1, $y1, $i * $floor ), $pt( $x1, $y0, $i * $floor ) );
		}
		$things[] = [ ( $x0 + $x1 ) * $sa + ( $y0 + $y1 ) * $ca, $area, '<path class="pc-house" d="' . $d . '"/>' . ( $steps ? '<path class="pc-floors" d="' . $steps . '"/>' : '' ) ];
	};
	for ( $c = 0; $c < $cols; $c++ ) {
		for ( $r = 0; $r < $rows; $r++ ) {
			$area        = $at( $c, $r );
			[ $x0, $y0 ] = [ $c * $pitch, $r * $pitch ];
			$edge        = max( abs( ( $c + 0.5 ) / $cols - 0.5 ), abs( ( $r + 0.5 ) / $rows - 0.5 ) ) * 2; // the town thins out towards its edges
			if ( 'open-spaces' === $area ) {
				for ( $i = 0; $i < 7; $i++ ) {
					[ $x, $y, $z ] = [ $x0 + 6 + $rnd() * ( $block - 12 ), $y0 + 6 + $rnd() * ( $block - 12 ), 9 + $rnd() * 5 ];
					$top           = explode( ' ', $pt( $x, $y, $z + 5 ) );
					$things[]      = [ 2 * ( $x * $sa + $y * $ca ), $area, sprintf( '<path class="pc-floors" d="%s"/><circle class="pc-house" cx="%s" cy="%s" r="%s"/>', $line( $pt( $x, $y ), $pt( $x, $y, $z ) ), $top[0], $top[1], round( 4.6 + $rnd() * 2.6, 1 ) ) ];
				}
				continue;
			}
			// How a block is cut into lots: a renewed block into a few towers, a village into many low houses.
			$lots = [ 'urban-renewal' => [ 2, 2 ], 'detailed-plans' => [ 1, 3 ], 'rural-arab' => [ 3, 3 ] ][ $area ] ?? [ 1 + (int) ( $rnd() * 2.6 ), 1 + (int) ( $rnd() * 2.6 ) ];
			[ $lw, $ld ] = [ $block / $lots[0], $block / $lots[1] ];
			for ( $i = 0; $i < $lots[0]; $i++ ) {
				for ( $j = 0; $j < $lots[1]; $j++ ) {
					[ $d, $e, $f ] = [ $rnd(), $rnd(), $rnd() ];
					if ( ! $area && $d > 0.96 - max( 0, $edge - 0.5 ) * 1.3 ) {
						continue;
					}
					if ( 'rural-arab' === $area && $d > 0.72 ) {
						continue;
					}
					$tower  = 'urban-renewal' === $area && ( $i + $j + $c + $r ) % 2 === 0;
					$floors = [ 'urban-renewal' => $tower ? 13 + (int) ( $e * 9 ) : 4 + (int) ( $e * 3 ), 'detailed-plans' => 5 + (int) ( $e * 4 ), 'rural-arab' => 1 + (int) ( $e * 2.4 ) ][ $area ] ?? ( $d < 0.05 ? 9 + (int) ( $e * 4 ) : 1 + (int) ( $e * $e * 6 ) );
					[ $sw, $sd ] = $tower ? [ 0.56, 0.56 ] : [ 0.7 + $e * 0.14, 0.7 + $f * 0.14 ];
					$x           = $x0 + $i * $lw + $lw * ( 1 - $sw ) / 2;
					$y           = $y0 + $j * $ld + $ld * ( 1 - $sd ) / 2;
					$house( $x, $y, $x + $lw * $sw, $y + $ld * $sd, $floors, $area );
				}
			}
		}
	}
	usort( $things, static fn( $p, $q ) => $p[0] <=> $q[0] ); // far first, so what stands in front covers what stands behind
	$town = '';
	foreach ( $things as [ , $area, $svg ] ) {
		$town .= $area ? '<g class="pc-plan" data-plan="' . $area . '">' . $svg . '</g>' : $svg;
	}

	// ---------------------------------------------------------------- the plans' ground and their boundaries
	$under = '';
	$over  = '';
	foreach ( $plans as $key => [ $c0, $r0, $c1, $r1 ] ) {
		$d      = $ring( [ [ $c0, $r0 ], [ $c1, $r0 ], [ $c1, $r1 ], [ $c0, $r1 ] ] );
		$under .= sprintf( '<path class="pc-plan pc-ground" data-plan="%s" d="%s"/>', $key, $d );
	}
	// A master plan is drawn round the whole town; a national one is a way that goes through it, from edge to edge.
	$over .= '<path class="pc-plan pc-bound" data-plan="master-plans" d="' . $ring( [ [ 0, 0 ], [ 8, 0 ], [ 8, 1 ], [ 11, 1 ], [ 11, 7 ], [ 9, 7 ], [ 9, 10 ], [ 2, 10 ], [ 2, 9 ], [ 0, 9 ] ] ) . '"/>';
	[ , $y ] = $corner( 0, 9 );
	$way     = '';
	foreach ( [ -7, 7 ] as $side ) {
		$way .= $line( $pt( -$far, $y + $side ), $pt( $far, $y + $side ) );
	}
	for ( $x = -14 * $pitch; $x < ( $cols + 14 ) * $pitch; $x += 26 ) {
		$way .= $line( $pt( $x, $y - 7 ), $pt( $x, $y + 7 ) );
	}
	$under .= '<path class="pc-plan pc-way" data-plan="national-plans" d="' . $way . '"/>';
	// A strategic plan decides where the town goes before there is a plan for any block: its main ways, and where they meet.
	[ $x, $y ] = $corner( 7, 7 );
	[ $e, $o ] = [ 7, 24 ]; // half the width of a way; how far from the crossing it stops, for the ring
	$axes      = '';
	foreach ( [ -$e, $e ] as $side ) {
		$axes .= $line( $pt( -$far, $y + $side ), $pt( $x - $o, $y + $side ) ) . $line( $pt( $x + $o, $y + $side ), $pt( $far, $y + $side ) );
		$axes .= $line( $pt( $x + $side, -$far ), $pt( $x + $side, $y - $o ) ) . $line( $pt( $x + $side, $y + $o ), $pt( $x + $side, $far ) );
	}
	foreach ( [ $o + 1, 10 ] as $radius ) {
		$axes .= $line( ...array_map( static fn( $i ) => $pt( $x + $radius * cos( $i * M_PI / 24 ), $y + $radius * sin( $i * M_PI / 24 ) ), range( 0, 47 ) ) ) . 'Z';
	}
	$under .= '<path class="pc-plan pc-axes" data-plan="strategic" d="' . $axes . '"/>';

	return sprintf(
		'<svg class="pc" viewBox="0 0 %d %d" aria-hidden="true" focusable="false"><path class="pc-roads" d="%s"/>%s<g class="pc-town">%s</g>%s</svg>',
		$w, $h, $roads, $under, $town, $over
	);
}
