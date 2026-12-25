<?php
/**
 * The roundabout: LOG's O seen from above (brand book chapter 06, and the first moment of the home page).
 *
 * An aerial roundabout at night, drawn in the logo's own units around the O's centre (0,0): the ring road is
 * the O (outer radius 190, inner 130), and its four arms are the roads that cut the O into quarters (60 wide).
 * src/home/roundabout.js shrinks it until the ring is the size of the logo's O, the city falls away, the ring turns
 * into the logo, its quarters lock, and thin lines run out of the O to the edges.
 *
 * The city is one still drawing. What moves by itself stands apart from it (the cars, and the ring as it lights up), so
 * the script can move whole pictures and nothing is drawn again on the way.
 *
 * On the home page the stage is the first thing in the body (header.php), printed as the moment's own first frame: the
 * visitor's first sight is the city at night, not a finished logo that the script then takes away.
 *
 * Colours are the night family and the map's tree green, all from the tokens. No orange: the logo brings it.
 */

defined( 'ABSPATH' ) || exit;

/**
 * The city at night: blocks, plaza, ring, arms, island and markings, in logo units; the scene spans -1200..1200 both
 * ways. Drawn from a fixed seed, so it is the same every time.
 */
function log_roundabout_city(): string {
	$n   = static fn( float $v ): string => rtrim( rtrim( sprintf( '%.1f', $v ), '0' ), '.' );
	$out = '';

	// A seeded random, so the city never changes between loads.
	$seed = 7;
	$rand = static function ( float $a, float $b ) use ( &$seed ): float {
		$seed = ( $seed * 1103515245 + 12345 ) & 0x7fffffff;
		return $a + ( $b - $a ) * ( $seed / 0x7fffffff );
	};

	// City blocks on a street grid, kept clear of the two roads and the roundabout's plaza.
	$blocks = '';
	$builds = '';
	for ( $gx = -1200; $gx < 1200; $gx += 150 ) {
		for ( $gy = -1200; $gy < 1200; $gy += 130 ) {
			$x = $gx + 13;
			$y = $gy + 13;
			$w = 124;
			$h = 104;
			// Trim against the roads (60 wide, with a 16 pavement on each side).
			foreach ( [ [ 'x', $x, $w ], [ 'y', $y, $h ] ] as [ $axis, $a, $len ] ) {
				if ( $a < 46 && $a + $len > -46 ) {
					if ( $a + $len / 2 < 0 ) {
						$len = -46 - $a;
					} else {
						$len -= 46 - $a;
						$a = 46;
					}
					if ( $axis === 'x' ) {
						[ $x, $w ] = [ $a, $len ];
					} else {
						[ $y, $h ] = [ $a, $len ];
					}
				}
			}
			if ( $w < 30 || $h < 30 ) {
				continue;
			}
			// Nothing inside the plaza around the ring.
			$cx = max( $x, min( 0, $x + $w ) );
			$cy = max( $y, min( 0, $y + $h ) );
			if ( hypot( $cx, $cy ) < 250 ) {
				continue;
			}
			$blocks .= sprintf( 'M%1$s %2$sh%3$sq4 0 4 4v%4$sq0 4-4 4h-%3$sq-4 0-4-4v-%4$sq0-4 4-4z', $n( $x + 4 ), $n( $y ), $n( $w - 8 ), $n( $h - 8 ) );
			// One to three buildings in each block, their roofs a shade lighter.
			$count = (int) round( $rand( 1, 3 ) );
			for ( $i = 0; $i < $count; $i++ ) {
				$bw = $rand( 22, min( 60, $w - 16 ) );
				$bh = $rand( 18, min( 48, $h - 16 ) );
				$bx = $x + 8 + $rand( 0, $w - 16 - $bw );
				$by = $y + 8 + $rand( 0, $h - 16 - $bh );
				$builds .= sprintf( 'M%1$s %2$sh%3$sv%4$sh-%3$sz', $n( $bx ), $n( $by ), $n( $bw ), $n( $bh ) );
			}
		}
	}
	$out .= '<path class="ra__blocks" d="' . $blocks . '"/><path class="ra__roofs" d="' . $builds . '"/>';
	$out .= '<circle class="ra__plaza" r="222"/>';

	// The ring road: the O.
	$out .= '<circle class="ra__ring" r="160" stroke-width="60"/>';

	// The arms: the ground's colour, laid over the ring, so they cut it into the O's four quarters.
	$out .= '<g class="ra__arms"><rect x="-1300" y="-30" width="2600" height="60"/><rect x="-30" y="-1300" width="60" height="2600"/></g>';

	// The island, planted.
	$trees = '';
	foreach ( [ [ 20, 66, 26 ], [ 95, 70, 22 ], [ 160, 58, 24 ], [ 230, 72, 20 ], [ 300, 60, 25 ], [ 0, 0, 30 ], [ 200, 18, 14 ] ] as [ $deg, $dist, $r ] ) {
		$trees .= sprintf( '<circle cx="%s" cy="%s" r="%d"/>', $n( $dist * sin( deg2rad( $deg ) ) ), $n( -$dist * cos( deg2rad( $deg ) ) ), $r );
	}
	$out .= '<circle class="ra__island" r="128"/><circle class="ra__kerb" r="118"/><g class="ra__trees">' . $trees . '</g>';

	// Markings: the ring's lane line, the arms' centre lines, give-way lines and a zebra on each arm.
	$marks = '<circle r="160" class="ra__lane"/>';
	foreach ( [ 0, 90, 180, 270 ] as $deg ) {
		$zebra = '';
		for ( $i = -24; $i <= 18; $i += 10 ) {
			$zebra .= sprintf( '<rect x="236" y="%d" width="24" height="5"/>', $i );
		}
		$marks .= sprintf(
			'<g transform="rotate(%1$d)"><path class="ra__lane" d="M290 0H1300"/><path class="ra__giveway" d="M196 2V28"/>%2$s</g>',
			$deg,
			$zebra
		);
	}
	$out .= '<g class="ra__marks">' . $marks . '</g>';

	return '<g transform="rotate(38)">' . $out . '</g>';
}

/**
 * The traffic, each car a small picture of its own: six on the ring (turning counter-clockwise, as traffic does here),
 * and one each way on every arm. data-ra-lane: which way it drives; data-deg: its arm.
 */
function log_roundabout_traffic(): string {
	$car  = '<g class="ra__car"><rect x="-8" y="-4.5" width="16" height="9" rx="2.5"/><circle class="ra__lamp" cx="8" cy="-2.6" r="1.6"/><circle class="ra__lamp" cx="8" cy="2.6" r="1.6"/></g>';
	$ring = '';
	foreach ( [ [ 10, 145 ], [ 75, 175 ], [ 140, 145 ], [ 200, 175 ], [ 262, 145 ], [ 318, 175 ] ] as [ $deg, $r ] ) {
		// On a counter-clockwise ring a car at angle a heads along -tangent: rotate so its nose (x+) points there.
		$ring .= sprintf( '<g transform="rotate(%1$d) translate(0 %2$d) rotate(180)">%3$s</g>', $deg, -$r, $car );
	}
	$out = '<svg class="ra__turning" viewBox="-190 -190 380 380">' . $ring . '</svg>';
	foreach ( [ 0, 90, 180, 270 ] as $deg ) {
		// Driving on the right: heading in (west, on this arm) the right-hand lane is the upper one.
		$out .= sprintf( '<svg class="ra__driving" data-ra-lane="in" data-deg="%d" viewBox="-12 -24 24 48"><g transform="translate(0 -15) rotate(180)">%s</g></svg>', $deg, $car );
		$out .= sprintf( '<svg class="ra__driving" data-ra-lane="out" data-deg="%d" viewBox="-12 -24 24 48"><g transform="translate(0 15)">%s</g></svg>', $deg, $car );
	}
	return $out;
}

/**
 * The home's opening, fixed over the page: the city, the ring as it lights up (the O, in its four quarters), the traffic,
 * the four lines that run out of the O, and the logo whose O the ring becomes.
 */
function log_roundabout(): string {
	$lines = '';
	foreach ( [ 'n', 'e', 's', 'w' ] as $dir ) {
		$lines .= '<i class="ra__line ra__line--' . $dir . '"></i>';
	}
	// A quarter of the O: between its two radii (190 and 130), 30 short of each axis.
	$quarters = '';
	foreach ( [ 0, 90, 180, 270 ] as $deg ) {
		$quarters .= sprintf( '<path transform="rotate(%d)" d="M30 187.6A190 190 0 0 0 187.6 30H126.5A130 130 0 0 1 30 126.5Z"/>', $deg );
	}
	return '<div class="ra ra--home" aria-hidden="true">'
		// The first frame: the ring takes .62 of the window's short side (380 / .62 = 613), as in roundabout.js.
		. '<div class="ra__sky"><svg class="ra__city" viewBox="-306.5 -306.5 613 613">' . log_roundabout_city() . '</svg></div>'
		. '<svg class="ra__o" viewBox="-190 -190 380 380">' . $quarters . '</svg>'
		. '<div class="ra__traffic">' . log_roundabout_traffic() . '</div>'
		. '<div class="ra__lines">' . $lines . '</div>'
		. '<div class="ra__logo">' . log_logo( [ 'variant' => 'night', 'label' => '' ] ) . '</div></div>';
}
