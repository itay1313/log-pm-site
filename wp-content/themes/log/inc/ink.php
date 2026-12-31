<?php
/**
 * The ink of Rubik Black: how wide its letters really are, so a line of type can be set to a measure and not to a guess.
 * LOG's own page (29.12.2026) sets the title as wide as its column and the figure, with its word, as wide as theirs: every
 * edge of ink stands on an edge of the page. Widths are read from the font's files (assets/fonts, weight 900).
 */

defined( 'ABSPATH' ) || exit;

/** The title's measure: one line of this many ems fills the page's two thirds. It is the width of "הפרויקטים שלנו". */
const LOG_MEASURE = 7.05;

/** @return array{0:float,1:float,2:float} The ink's width, and the air at its left and at its right, in ems. */
function log_ink( string $text ): array {
	static $font = [ // per 1000 em: advance, left bearing, right bearing
		' ' => [ 186, 0, 0 ], 'א' => [ 674, 40, 40 ], 'ב' => [ 599, 31, 23 ], 'ג' => [ 514, 45, 20 ], 'ד' => [ 559, 23, 23 ], 'ה' => [ 668, 47, 41 ],
		'ו' => [ 327, 47, 47 ], 'ז' => [ 433, 25, 25 ], 'ח' => [ 673, 47, 41 ], 'ט' => [ 661, 41, 27 ], 'י' => [ 323, 45, 45 ], 'ך' => [ 544, 12, 41 ],
		'כ' => [ 537, 37, 28 ], 'ל' => [ 545, 16, 28 ], 'ם' => [ 648, 47, 41 ], 'מ' => [ 720, 29, 41 ], 'ן' => [ 317, 47, 47 ], 'נ' => [ 469, 32, 25 ],
		'ס' => [ 656, 41, 28 ], 'ע' => [ 675, 29, 41 ], 'ף' => [ 590, 29, 41 ], 'פ' => [ 597, 36, 28 ], 'ץ' => [ 590, 9, 24 ], 'צ' => [ 629, 17, 40 ],
		'ק' => [ 696, 47, 19 ], 'ר' => [ 562, 30, 41 ], 'ש' => [ 805, 47, 41 ], 'ת' => [ 751, 35, 41 ], '-' => [ 471, 46, 46 ], '׳' => [ 295, 28, 5 ],
		'״' => [ 567, 28, 5 ], '0' => [ 718, 41, 43 ], '1' => [ 557, 9, 56 ], '2' => [ 704, 35, 39 ], '3' => [ 709, 23, 34 ], '4' => [ 735, 26, 28 ],
		'5' => [ 690, 23, 26 ], '6' => [ 692, 20, 21 ], '7' => [ 625, 28, 26 ], '8' => [ 712, 36, 36 ], '9' => [ 683, 21, 21 ], '.' => [ 312, 42, 42 ],
		',' => [ 303, 18, 23 ], ':' => [ 322, 47, 47 ], '?' => [ 653, 24, 25 ], '!' => [ 330, 51, 51 ], '–' => [ 561, 46, 46 ], "'" => [ 264, 29, 29 ],
		'"' => [ 519, 29, 29 ], '&' => [ 783, 34, 15 ], '(' => [ 423, 29, 22 ], ')' => [ 423, 22, 29 ], '/' => [ 579, 21, 21 ],
	];
	$letters = preg_split( '//u', trim( $text ), -1, PREG_SPLIT_NO_EMPTY );
	if ( ! $letters ) {
		return [ 0.0, 0.0, 0.0 ];
	}
	$at    = static fn( string $c ): array => $font[ $c ] ?? [ 620, 40, 40 ];
	$rtl   = (bool) preg_match( '/\p{Hebrew}/u', $text );
	$left  = $at( $rtl ? end( $letters ) : $letters[0] )[1];
	$right = $at( $rtl ? $letters[0] : end( $letters ) )[2];
	$width = array_sum( array_map( static fn( $c ) => $at( $c )[0], $letters ) ) - $left - $right;
	return [ $width / 1000, $left / 1000, $right / 1000 ];
}

/**
 * The ink of a big figure in Assistant Light (wght 300 of the same files): every digit is .482 em wide, but its edges are its own.
 *
 * @return array{0:float,1:float} The ink's width, and the air at the edge it starts from (the right one), in ems.
 */
function log_figure_ink( string $digits ): array {
	$left  = [ 48, 52, 38, 28, 17, 25, 52, 44, 40, 42 ];
	$right = [ 47, 52, 45, 51, 30, 48, 42, 42, 41, 52 ];
	$ink   = 0;
	foreach ( str_split( $digits ) as $d ) {
		$ink += $d === '1' ? 443 : 482;
	}
	[ $l, $r ] = [ $left[ (int) $digits[0] ], $right[ (int) substr( $digits, -1 ) ] ];
	return [ round( ( $ink - $l - $r ) / 1000, 3 ), $r / 1000 ];
}

/**
 * Break a title into at most $most lines, as even as they can be. Fewest lines first: a title that fits the measure in two
 * never stands in three. A dash stays with the word before it.
 *
 * @return array{0:string[],1:float} The lines, and the width in ems of the widest (never under the measure).
 */
function log_break_title( string $text, int $most ): array {
	$words = explode( ' ', preg_replace( '/ (?=[–-]( |$))/u', "\u{00A0}", trim( preg_replace( '/\s+/u', ' ', $text ) ) ) );
	$n     = count( $words );
	$ink   = static fn( int $a, int $b ): float => log_ink( str_replace( "\u{00A0}", ' ', implode( ' ', array_slice( $words, $a, $b - $a ) ) ) )[0];
	$best  = [ [ $text ], LOG_MEASURE ];
	for ( $k = 1; $k <= min( $most, $n ); $k++ ) {
		$ways = [ [ 0 ] ]; // where each line begins
		for ( $l = 1; $l < $k; $l++ ) {
			$more = [];
			foreach ( $ways as $way ) {
				for ( $j = end( $way ) + 1; $j <= $n - $k + $l; $j++ ) {
					$more[] = [ ...$way, $j ];
				}
			}
			$ways = $more;
		}
		$least = null;
		foreach ( $ways as $way ) {
			$widths = [];
			foreach ( $way as $l => $j ) {
				$widths[] = $ink( $j, $way[ $l + 1 ] ?? $n );
			}
			$cost = [ max( LOG_MEASURE, ...$widths ), array_sum( array_map( static fn( $w ) => $w * $w, $widths ) ) ]; // no wider than it must, then even
			if ( $least === null || $cost < $least ) {
				$least = $cost;
				$lines = array_map( static fn( $l ) => implode( ' ', array_slice( $words, $way[ $l ], ( $way[ $l + 1 ] ?? $n ) - $way[ $l ] ) ), array_keys( $way ) );
				$best  = [ $lines, $cost[0] ];
			}
		}
		if ( $best[1] <= LOG_MEASURE ) {
			break;
		}
	}
	return $best;
}

/**
 * The title of a page, set to the measure: its lines, broken by the ink, each with the air of its first letter taken off, so
 * the letters themselves stand on the page's edge. A narrow window breaks it again for itself (.opener__br).
 * --em: the widest line in ems (opener.css divides the column by it); --em-s: the same on a narrow window.
 *
 * @return array{0:string,1:string} The escaped HTML and the style.
 */
function log_set_title( string $text, bool $name = false ): array {
	[ $lines, $em ]   = log_break_title( $text, $name ? 2 : 3 );
	[ $narrow, $ems ] = log_break_title( $text, 4 );
	$ends = []; // after which words a narrow window turns the line
	$sum  = 0;
	foreach ( $narrow as $line ) {
		$ends[] = $sum += count( explode( ' ', $line ) );
	}
	array_pop( $ends );
	$html = [];
	$at   = 0;
	foreach ( $lines as $line ) {
		$words = [];
		foreach ( explode( ' ', $line ) as $word ) {
			$at++;
			$words[] = esc_html( $word ) . ( in_array( $at, $ends, true ) ? '<br class="opener__br">' : '' );
		}
		$html[] = sprintf( '<span class="opener__line" style="--air:%s"><span>%s</span></span>', round( log_ink( $line )[2], 3 ), implode( ' ', $words ) );
	}
	return [ implode( ' ', $html ), sprintf( '--em:%s;--em-s:%s', round( $em, 3 ), round( $ems, 3 ) ) ];
}
