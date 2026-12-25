<?php
/**
 * Helpers for the web brand book at /brand (page-brand.php, template-parts/brand/*).
 *
 * The book follows LOG's brand book chapter by chapter (01 to 14) and is a run of 1280×720 sheets, the same
 * sheets on screen and in the PDF (tools/brand-pdf.mjs). A sheet opens with its chapter label, one headline that
 * ends in the page's one orange dot, and a sentence; it closes with the folio. Values come from the theme's
 * tokens; photographs are LOG's own and live in uploads/log-brand/, outside the public repository.
 */

defined( 'ABSPATH' ) || exit;

/** The chapters, in order: number => name. The contents sheet, the rail and every sheet's label read this. */
function log_bk_chapters(): array {
	return [
		'01' => 'איך משתמשים בספר',
		'02' => 'הרעיון',
		'03' => 'הטון שלנו',
		'04' => 'דוגמאות לשימוש', // early, so every specimen after it is seen as a piece of these slides (LOG, 2.12.2026)
		'05' => 'הלוגו',
		'06' => 'צבע',
		'07' => 'טיפוגרפיה וגריד',
		'08' => 'הקו הדק',
		'09' => 'רקעים',
		'10' => 'צילום',
		'11' => 'אייקונים',
		'12' => 'נתונים',
		'13' => 'רשתות',
		'14' => 'מה לא עושים',
	];
}

/**
 * Opens a sheet. $n is its chapter ('' for the cover, contents and closing); the chapter's first sheet carries
 * the anchor the contents and the rail link to. $ground: day | night.
 */
function log_bk_open( string $n, string $label, string $class = '', string $ground = 'day' ): void {
	static $seen = [];
	$first      = $n !== '' && empty( $seen[ $n ] );
	$seen[ $n ] = true;
	if ( $first ) {
		log_bk_opener( $n );
	}
	$GLOBALS['log_bk_chapter'] = $n;
	printf(
		'<section class="bk-page bk-page--%1$s %2$s" data-chapter="%3$s" aria-label="%4$s">',
		$ground === 'night' ? 'night' : 'day',
		esc_attr( $class ),
		esc_attr( $n ),
		esc_attr( $label )
	);
}

/**
 * The book's grid on night: one vertical and one horizontal hairline, crossing at the same point on every night sheet
 * (cover, chapter openers, the last two sheets, and the night slides), the dot where they cross. The horizontal line
 * is orange from the crossing to the edge and runs out into grey through a short smear (LOG, 2.12.2026: "the line to
 * build the whole language on"). Paper sheets carry the same horizontal line as their folio.
 */
const LOG_BK_CROSS = [ 139, 588 ];

function log_bk_cross( int $x = LOG_BK_CROSS[0], int $y = LOG_BK_CROSS[1] ): string {
	return sprintf( '<span class="bk-cross" style="--x: %d; --y: %d" aria-hidden="true"><i class="bk-cross__v"></i><i class="bk-cross__h"></i><i class="bk-cross__dot"></i></span>', $x, $y );
}

/**
 * Figures that stand on a line and touch it (LOG, 24.12.2026). A round figure is drawn a hair below the baseline, so a
 * line at the baseline cuts it: each round one is lifted by that much (.is-round), and all of them touch in one height.
 */
function log_bk_figures( string $n ): string {
	return preg_replace_callback( '/\d/', static fn( array $d ) => '<span' . ( strpos( '035689', $d[0] ) !== false ? ' class="is-round"' : '' ) . '>' . $d[0] . '</span>', esc_html( $n ) );
}

/**
 * A chapter's opening sheet: night over one of LOG's places, the chapter's number very large in the book's figure
 * style, standing on the horizontal line, and its name set heavy at the number's head. The number says which chapter it is, so nothing small is written. The two lines cross where they
 * cross on the cover, on every opener. It carries the anchor the contents and the rail link to.
 */
function log_bk_opener( string $n ): void {
	$chapters = log_bk_chapters();
	$i        = (int) $n - 1;
	$photo    = [ 'aerial-night.jpg', 'night-city.jpg', 'aerial.jpg' ][ $i % 3 ];
	// Two chapters open on the place drawn instead of photographed: the one that sets the grounds, and the one with the map.
	$drawn    = [ '09' => 5, '12' => 31 ][ $n ] ?? 0;
	// The highest ink of the name stands level with the highest ink of its number (LOG, 24.12.2026): a lamed in the first
	// line rises over the other letters, and the figures without a round one beside them start lower. In sheet units.
	$drop = ( in_array( $n, [ '03', '05', '10', '14' ], true ) ? 15.5 : 0 ) + ( [ '11' => 12.5, '12' => 6.8, '14' => 12 ][ $n ] ?? 0 );
	printf(
		'<section class="bk-page bk-page--night bk-opener" id="ch-%1$s" data-chapter="%1$s" data-name="%2$s" aria-label="פרק %1$s: %2$s" style="--y: %5$d; --focus: %6$d%%; --drop: %8$s">%3$s%4$s<p class="bk-opener__n" aria-hidden="true">%7$s</p><div class="bk-opener__body">',
		esc_attr( $n ),
		esc_attr( $chapters[ $n ] ?? '' ),
		$drawn ? log_city( [ 'seed' => $drawn, 'cols' => 15, 'rows' => 9, 'scale' => 0.74, 'theta' => 30 + $drawn % 9, 'cx' => 0.36, 'cy' => 0.62, 'class' => 'bk-opener__city' ] ) : log_bk_photo( $photo, '', 'bk-photo--bleed', 'dark' ), // phpcs:ignore WordPress.Security.EscapeOutput
		log_bk_cross(), // phpcs:ignore WordPress.Security.EscapeOutput
		LOG_BK_CROSS[1],
		[ 30, 62, 46, 78, 20 ][ $i % 5 ],
		log_bk_figures( $n ), // phpcs:ignore WordPress.Security.EscapeOutput -- escaped in log_bk_figures()
		esc_attr( (string) $drop )
	);
	log_bk_title( $chapters[ $n ] ?? '', 'h2', 'bk-title--opener' );
	echo '</div>';
	if ( $n === '09' ) {
		echo log_bk_downloads(); // phpcs:ignore WordPress.Security.EscapeOutput -- built and escaped in log_bk_downloads()
	}
	echo '</section>';
}

/**
 * The grounds people can take with them: the drawn city (inc/city.php) from six places, each a 3840×2160 JPG in
 * assets/brand/backgrounds/. slug => [ name, the city's settings ]. The files are drawn from these settings by
 * tools/brand-backgrounds.mjs: change one here, run the tool, commit the pictures it writes.
 */
function log_bk_backgrounds(): array {
	return [
		'west'    => [ 'עיר משמאל', [ 'seed' => 5, 'cols' => 18, 'rows' => 12, 'scale' => 0.96, 'theta' => 35, 'cx' => 0.3, 'cy' => 0.7, 'dims' => false, 'area' => false, 'ghosts' => true, 'bound_dot' => false, 'plan' => [ [ 7, 5 ], [ 10, 5 ], [ 10, 7 ], [ 7, 7 ] ] ] ],
		'east'    => [ 'עיר מימין', [ 'seed' => 29, 'cols' => 18, 'rows' => 12, 'scale' => 0.92, 'theta' => 52, 'cx' => 0.74, 'cy' => 0.66, 'dims' => false, 'area' => false, 'ghosts' => true, 'bound_dot' => false, 'plan' => [ [ 8, 5 ], [ 10, 5 ], [ 10, 8 ], [ 8, 8 ] ] ] ],
		'horizon' => [ 'קו רקיע', [ 'seed' => 11, 'cols' => 26, 'rows' => 9, 'scale' => 0.82, 'theta' => 31, 'cx' => 0.5, 'cy' => 0.9, 'fade' => [ 120, 420 ] ] ],
		'centre'  => [ 'מרכז העיר', [ 'seed' => 3, 'cols' => 10, 'rows' => 9, 'scale' => 1.7, 'theta' => 42, 'cx' => 0.5, 'cy' => 0.62, 'density' => 1 ] ],
		'far'     => [ 'מבט מרחוק', [ 'seed' => 17, 'cols' => 30, 'rows' => 24, 'scale' => 0.54, 'theta' => 28, 'cx' => 0.5, 'cy' => 0.5, 'dims' => false, 'area' => false, 'ghosts' => true, 'bound_dot' => false, 'plan' => [ [ 17, 9 ], [ 21, 9 ], [ 21, 12 ], [ 17, 12 ] ] ] ],
		'plan'    => [ 'תכנית', [ 'seed' => 23, 'cols' => 20, 'rows' => 16, 'scale' => 0.92, 'theta' => 38, 'cx' => 0.5, 'cy' => 0.5, 'dims' => false, 'area' => false, 'ghosts' => true, 'plan' => [ [ 7, 6 ], [ 12, 6 ], [ 12, 8 ], [ 13, 8 ], [ 13, 10 ], [ 9, 10 ], [ 9, 9 ], [ 7, 9 ] ], 'sign' => [ 1, 2 ], 'pins' => [ [ 5, 5, 2 ], [ 15, 11.5, 3 ] ] ] ],
	];
}

/** Where a ground's picture lives. $small: the thumbnail the book shows. '' until tools/brand-backgrounds.mjs has drawn it. */
function log_bk_background_url( string $slug, bool $small = false ): string {
	$file = '/assets/brand/backgrounds/log-background-' . $slug . ( $small ? '-s' : '' ) . '.jpg';
	return is_readable( get_theme_file_path( $file ) ) ? get_theme_file_uri( $file ) : '';
}

/**
 * The grounds as things to take: six small pictures under the line of chapter 09's opening sheet. Each is a link
 * that saves its full-size JPG. Nothing is printed until the pictures have been drawn.
 */
function log_bk_downloads(): string {
	$items = '';
	foreach ( log_bk_backgrounds() as $slug => [ $name ] ) {
		$file  = log_bk_background_url( $slug );
		$small = log_bk_background_url( $slug, true );
		if ( $file === '' || $small === '' ) {
			continue;
		}
		$items .= sprintf(
			'<li><a href="%1$s" download="LOG-background-%2$s.jpg" aria-label="%3$s"><img src="%4$s" alt="" width="480" height="270" loading="lazy" decoding="async"><span>%5$s</span></a></li>',
			esc_url( $file ),
			esc_attr( $slug ),
			esc_attr( 'הורדת הרקע "' . $name . '", קובץ JPG' ),
			esc_url( $small ),
			esc_html( $name )
		);
	}
	if ( $items === '' ) {
		return '';
	}
	return '<div class="bk-get"><p class="bk-get__label"><svg viewBox="0 0 12 12" aria-hidden="true" focusable="false"><path d="M6 1v8M2.5 5.5 6 9l3.5-3.5M1.5 11h9"/></svg><b>רקעים להורדה</b> · לוחצים על תמונה והיא נשמרת במחשב · <span dir="ltr">JPG 3840×2160</span></p><ul>' . $items . '</ul></div>';
}

/**
 * Closes a sheet with its folio, the footer every slide of LOG's has (07, "פוטר"): the horizontal line from edge to
 * edge, opening with a short stretch of orange that runs out into grey; under it the page
 * number in the figure style with the total, the chapter's name, and the logo's mark at the end side. Beside the
 * number, LOG's O: its four quarters are the book's four quarters, and the orange one is where this page stands.
 * main.js writes the total and the quarter; without script the O has no orange quarter.
 */
function log_bk_close( bool $folio = true ): void {
	if ( $folio ) {
		$chapters = log_bk_chapters();
		$n        = $GLOBALS['log_bk_chapter'] ?? '';
		printf(
			'<footer class="bk-folio"><span class="bk-folio__o" aria-hidden="true">%1$s</span><span class="bk-folio__n" aria-hidden="true"><i></i><small data-folio-of></small></span><span class="bk-folio__name">%2$s</span>%3$s</footer>',
			log_bk_quarters(), // phpcs:ignore WordPress.Security.EscapeOutput
			esc_html( isset( $chapters[ $n ] ) ? $n . ' · ' . $chapters[ $n ] : 'ספר המותג של לוג' ),
			log_logo( [ 'variant' => 'color' ] ) // phpcs:ignore WordPress.Security.EscapeOutput -- built in log_logo()
		);
	}
	echo '</section>';
}

/**
 * LOG's O as an instrument (05, "ה־O ככלי"): its four quarters, cut where the logo cuts them, in the thin line.
 * $on is the quarter that is "here" (1 to 4, clockwise from the top right, the logo's first orange quarter): it is
 * orange; the quarters before it are drawn in the line, the ones after it are a fainter grey. 0: none is on yet, which
 * is how the folio starts until main.js says which quarter the page is in (data-quarter on the svg).
 */
function log_bk_quarters( int $on = 0, string $class = '' ): string {
	return log_o_quarters( $on, trim( 'bk-quarters ' . $class ) );
}

/**
 * A headline's text with its orange stop, the last word and the stop held together so the dot never starts a line
 * of its own. $html is escaped already.
 */
function log_bk_dotted( string $html ): string {
	$at = strrpos( $html, ' ' );
	$end = $at === false ? $html : substr( $html, $at + 1 );
	return ( $at === false ? '' : substr( $html, 0, $at + 1 ) ) . '<span class="bk-end">' . $end . '<span class="bk-dot">.</span></span>';
}

/** A headline. $text comes without its full stop: the stop is added as the page's orange dot. */
function log_bk_title( string $text, string $tag = 'h2', string $class = '' ): void {
	// The empty side of each opening letter in Rubik Black, in thousandths of its size. The headline moves out by it, so
	// its ink and not its box starts on the sheet's edge, under the label and over the sentence (LOG, 24.12.2026).
	static $bearing = [
		'א' => 33, 'ב' => 21, 'ג' => 14, 'ד' => 12, 'ה' => 27, 'ו' => 46, 'ז' => 11, 'ח' => 32, 'ט' => 20, 'י' => 42, 'כ' => 21,
		'ל' => 14, 'מ' => 32, 'נ' => 16, 'ס' => 15, 'ע' => 34, 'פ' => 19, 'צ' => 35, 'ק' => 8, 'ר' => 31, 'ש' => 39, 'ת' => 32,
	];
	printf(
		'<%1$s class="bk-title %2$s" style="--bearing: %4$d">%3$s</%1$s>',
		tag_escape( $tag ),
		esc_attr( $class ),
		log_bk_dotted( wp_kses( $text, [ 'br' => [] ] ) ), // phpcs:ignore WordPress.Security.EscapeOutput -- escaped above
		$bearing[ mb_substr( trim( $text ), 0, 1 ) ] ?? 0 // phpcs:ignore WordPress.Security.EscapeOutput -- a number
	);
}

/** The head of a sheet: "07 · הקו הדק", the headline, and one sentence under it. */
function log_bk_head( string $n, string $title, string $lede = '' ): void {
	$chapters = log_bk_chapters();
	echo '<header class="bk-head">';
	if ( isset( $chapters[ $n ] ) ) {
		printf( '<p class="bk-kicker"><b>%s</b> · %s</p>', esc_html( $n ), esc_html( $chapters[ $n ] ) );
	}
	log_bk_title( $title );
	if ( $lede !== '' ) {
		printf( '<p class="bk-lede">%s</p>', esc_html( $lede ) );
	}
	echo '</header>';
}

/** The URL of one of LOG's photographs in uploads/log-brand/, or '' while it hasn't been uploaded. */
function log_bk_photo_url( string $file ): string {
	static $up = null;
	$up ??= wp_upload_dir();
	return is_readable( $up['basedir'] . '/log-brand/' . $file ) ? $up['baseurl'] . '/log-brand/' . rawurlencode( $file ) : '';
}

/**
 * A photograph in its frame. Without the file the frame still stands, on the night ground, so the book reads whole.
 * $scrim: '' (people: never a layer), or light | mid | dark (places under text: the one transparent, greying layer).
 */
function log_bk_photo( string $file, string $alt = '', string $class = '', string $scrim = '' ): string {
	// A place under a layer is grey anyway: when a grey copy ("-g") was uploaded it is used as it is, which spares the
	// browser a filter on every frame and the PDF a re-drawn bitmap per photograph.
	if ( $scrim && log_bk_photo_url( str_replace( '.jpg', '-g.jpg', $file ) ) !== '' ) {
		$file   = str_replace( '.jpg', '-g.jpg', $file );
		$class .= ' bk-photo--grey';
	}
	$url = log_bk_photo_url( $file );
	// The first photograph of the book is the cover's: it is fetched at once, and the opening waits for it.
	static $first = true;
	$load  = $first ? 'loading="eager" fetchpriority="high"' : 'loading="lazy"';
	$first = false;
	return sprintf(
		'<figure class="bk-photo %1$s%2$s%3$s">%4$s</figure>',
		esc_attr( $class ),
		$scrim ? ' bk-photo--scrim bk-photo--' . esc_attr( $scrim ) : '',
		$url ? '' : ' bk-photo--none',
		$url ? sprintf( '<img src="%s" alt="%s" %s decoding="async">', esc_url( $url ), esc_attr( $alt ), $load ) : ''
	);
}

/**
 * The rules under a specimen: short lines between thin rules, each led by the same short grey stroke. A rule is "text"
 * or [ 'label', 'text' ]. No rule is singled out in orange: the page's one orange is its headline's dot.
 */
function log_bk_rules( array $rules, string $class = '' ): void {
	echo '<ul class="bk-rules ' . esc_attr( $class ) . '">';
	foreach ( $rules as $i => $rule ) {
		[ $label, $text ] = is_array( $rule ) ? $rule : [ '', $rule ];
		printf(
			'<li>%s%s</li>',
			$label !== '' ? '<b>' . esc_html( $label ) . ':</b> ' : '',
			esc_html( $text )
		);
	}
	echo '</ul>';
}

/**
 * The book's quote: the words in Rubik Light, large, never in quotation marks of the font; whose words they are in small
 * type under them. No ornament and no line of its own: LOG's O only marks where we are (LOG, 14.12.2026). A quote ends in a full stop;
 * three dots only stand for words left out in the middle. $label (optional) is the small line over it.
 */
function log_bk_quote( string $text, string $label = '', string $who = '', string $class = '' ): string {
	return sprintf(
		'<blockquote class="bk-q %1$s">%2$s<p class="bk-q__text">%3$s</p>%4$s</blockquote>',
		esc_attr( $class ),
		$label !== '' ? '<p class="bk-kicker bk-kicker--works">' . esc_html( $label ) . '</p>' : '',
		esc_html( $text ),
		$who !== '' ? '<footer>' . wp_kses( $who, [ 'b' => [] ] ) . '</footer>' : ''
	);
}

/** Numbered rows between thin rules: a light figure, a heavy name, a line of text. [ name, text ] each. */
function log_bk_rows( array $rows, string $class = '' ): void {
	echo '<ol class="bk-rows ' . esc_attr( $class ) . '">';
	foreach ( array_values( $rows ) as $i => [ $name, $text ] ) {
		printf(
			'<li><span class="bk-rows__n" aria-hidden="true">%02d</span><h3>%s</h3><p>%s</p></li>',
			$i + 1,
			esc_html( $name ),
			esc_html( $text )
		);
	}
	echo '</ol>';
}

/**
 * One colour as a band of the sheet. Only the token's name is written here: its value is read from the live CSS
 * by src/brand/main.js, so the book can never disagree with the site. $on is the token text takes on it; $share
 * is its share of a typical page (the bands open in those proportions, then even out as the sheet is scrolled).
 */
function log_bk_band( string $token, string $on, int $share, string $name, string $role ): void {
	printf(
		'<figure class="bk-band" style="--sw: var(--%1$s); --on: var(--%2$s); --share: %3$d"><figcaption><b>%4$s</b><span class="bk-band__hex" data-token-value="--%1$s"></span><span class="bk-band__role">%5$s</span></figcaption></figure>',
		esc_attr( $token ),
		esc_attr( $on ),
		$share,
		esc_html( $name ),
		esc_html( $role )
	);
}

/* ------------------------------------------------------------------ data pieces, full size and inside miniatures */

/** The bar chart of chapter 12. Visits by month; the months the headline talks about are orange, the rest grey. */
function log_bk_chart(): string {
	$months = [ 'ינו' => 149, 'פבר' => 143, 'מרץ' => 161, 'אפר' => 516, 'מאי' => 575, 'יוני' => 1972, 'יולי' => 3107, 'אוג' => 1606, 'ספט' => 1294 ];
	$max    = max( $months );
	$bars   = '';
	foreach ( $months as $name => $value ) {
		$bars .= sprintf(
			'<li class="%s" style="--v:%s"><span class="bk-chart__value">%s</span><i class="bk-chart__bar"></i><span class="bk-chart__month">%s</span></li>',
			[ 'יוני' => 'is-over', 'יולי' => 'is-now', 'אוג' => 'is-now', 'ספט' => 'is-now' ][ $name ] ?? '', // June's bar ends just under an average: its number stands clear over the line
			esc_attr( round( $value / $max, 4 ) ),
			esc_html( number_format_i18n( $value ) ),
			esc_html( $name )
		);
	}
	$avg = static fn( int $v, string $label ) => sprintf(
		'<p class="bk-chart__avg" style="--v:%s"><span>%s: %s</span></p>',
		esc_attr( round( $v / $max, 4 ) ),
		esc_html( $label ),
		esc_html( number_format_i18n( $v ) )
	);
	return '<figure class="bk-chart"><div class="bk-chart__plot">' . $avg( 2002, 'ממוצע יולי עד ספטמבר' ) . $avg( 546, 'ממוצע אפריל ומאי' )
		. '<ol class="bk-chart__bars">' . $bars . '</ol></div><figcaption>מקור: דוח תנועת הגולשים באתר לוג. ביקורים, לא מבקרים ייחודיים. יוני לא נכלל בממוצעים.</figcaption></figure>';
}

/**
 * The timeline of chapter 12, the book's model of an axis (it follows the junction's, 02): the line edge to edge, the
 * same tick through it at every month, what is counted over the line, the month and what happened in it under the line. The line is grey up
 * to the month we are in and orange from there; the dot stands on the line at that month's tick, and nowhere else.
 */
function log_bk_timeline(): string {
	$months = [ [ 'יולי', 6, '6.7', 'פגישת הצעה' ], [ 'אוגוסט', 7, '11.8', 'החווה החקלאית' ], [ 'ספטמבר', 4, '3.9', 'יום צילום' ], [ 'אוקטובר', 5, '1.10', 'מילון המונחים' ] ];
	$out    = '<div class="bk-timeline"><i class="bk-timeline__line" aria-hidden="true"></i><ol>';
	foreach ( $months as $i => [ $name, $count, $date, $event ] ) {
		$out .= sprintf(
			'<li%1$s><p class="bk-timeline__count"><span class="bk-timeline__n">%2$d</span> מועדים</p><i class="bk-timeline__tick" aria-hidden="true"></i><h3>%3$s</h3><p class="bk-timeline__event"><b>%4$s</b>%5$s</p></li>',
			$i === 3 ? ' class="is-now"' : '',
			(int) $count,
			esc_html( $name ),
			esc_html( $date ),
			esc_html( $event )
		);
	}
	return $out . '</ol></div>';
}

/**
 * A Gantt chart in the language: one row per task between thin rules, months as ticks along the top. What is done is
 * a solid bar, what is planned a dashed outline (the dashed line is only for what doesn't exist yet), and today is a
 * dashed orange line down the chart, so it doesn't compete with the rules, with the page's dot where it meets the months.
 */
function log_bk_gantt(): string {
	$months = [ 'יולי', 'אוג', 'ספט', 'אוק', 'נוב', 'דצמ' ];
	$tasks  = [
		[ 'איסוף נתונים', 0, 1.6, 'done' ],
		[ 'מסמך מדיניות', 1.2, 2.8, 'done' ],
		[ 'שיתוף ציבור', 2.6, 4.4, 'now' ],
		[ 'הגשה לוועדה', 4.2, 5.6, 'plan' ],
	];
	$today = 3.4;
	$head  = '';
	foreach ( $months as $i => $m ) {
		$head .= '<li style="--at:' . $i . '">' . esc_html( $m ) . '</li>';
	}
	$rows = '';
	foreach ( $tasks as [ $name, $from, $to, $state ] ) {
		$rows .= sprintf( '<li class="is-%1$s"><b>%2$s</b><i style="--from:%3$s;--to:%4$s"></i></li>', esc_attr( $state ), esc_html( $name ), $from, $to );
	}
	return '<div class="bk-gantt" style="--n:' . count( $months ) . ';--today:' . $today . '"><ol class="bk-gantt__months" aria-hidden="true">' . $head . '</ol><ol class="bk-gantt__rows">' . $rows . '</ol><i class="bk-gantt__today" aria-hidden="true"></i></div>';
}

/**
 * The table, with a designer's hand: column heads large enough to read across the room, one whole row singled out
 * (a light orange ground and an orange edge at its start), numbers in the figure style set to their last digit, and the
 * stage drawn with LOG's O: one quarter per stage, the stage reached in orange.
 */
function log_bk_table( bool $caption = true ): string {
	$stages = [ 'תכנון' => 1, 'אישור' => 2, 'הקמה' => 3, 'הושלם' => 4 ];
	$rows   = [ [ 'רמת השרון', 'תכנון', '240' ], [ 'בת ים', 'הקמה', '1,410' ], [ 'חצור הגלילית', 'הושלם', '120' ], [ 'אילת', 'אישור', '395' ] ];
	$body   = '';
	foreach ( $rows as $i => [ $place, $stage, $units ] ) {
		$body .= sprintf(
			'<tr%1$s><th scope="row">%2$s</th><td class="bk-tbl__stage">%3$s<span>%4$s</span></td><td class="bk-tbl__n">%5$s</td></tr>',
			$i === 1 ? ' class="is-key"' : '',
			esc_html( $place ),
			log_bk_quarters( $stages[ $stage ], 'is-stage' ), // phpcs:ignore WordPress.Security.EscapeOutput
			esc_html( $stage ),
			esc_html( $units )
		);
	}
	return '<table class="bk-tbl"><thead><tr><th scope="col">פרויקט</th><th scope="col">שלב</th><th scope="col" class="bk-tbl__n">יחידות דיור</th></tr></thead><tbody>' . $body . '</tbody></table>'
		. ( $caption ? '<p class="bk-tbl__src">מקור: נתוני דוגמה. השלב בעיגול: רבע לכל שלב, הכתום הוא השלב שהפרויקט נמצא בו.</p>' : '' );
}

/** A person in a circle: 'split' (orange and grey quarters) or 'halves' (black only), the photograph inset from the ring. */
function log_bk_person( string $file, string $kind = 'split' ): string {
	$url = log_bk_photo_url( $file );
	return log_circle( $kind, $url ? '<img src="' . esc_url( $url ) . '" alt="" loading="lazy" decoding="async">' : '', [ 'draw' => '' ] );
}

/**
 * The footer of a paper slide (07, "פוטר"): the line at 672 from edge to edge, it opens with a short
 * orange stretch, always the same length; under it LOG's O with the deck's quarter, the slide's number over the total, the deck's name, the logo's mark.
 */
function log_bk_slide_foot( int $n, int $of = 24, string $name = 'סיכום פעילות · יולי עד אוקטובר 2026' ): string {
	return sprintf(
		'<div class="m-foot" aria-hidden="true"><span class="m-foot__o">%1$s</span><span class="m-foot__n">%2$02d<small>/ %3$02d</small></span><span class="m-foot__name">%4$s</span><span class="m-mark">%5$s</span></div>',
		log_bk_quarters( (int) min( 4, ceil( $n / $of * 4 ) ) ), // phpcs:ignore WordPress.Security.EscapeOutput
		$n,
		$of,
		esc_html( $name ),
		log_logo( [ 'variant' => 'color' ] ) // phpcs:ignore WordPress.Security.EscapeOutput
	);
}

/**
 * A miniature: a slide, post, story or banner drawn live at a fraction of its real size ($scale of a sheet pixel),
 * with the same lines, dots and type as the real thing. Every example in the book is one of these, not a picture.
 */
function log_bk_mini( string $type, float $scale = 0.3, array $a = [] ): string {
	// A miniature is small on the sheet: it takes the 900px copy of a photograph ("-s") when one was uploaded.
	$small = static fn( string $file ) => log_bk_photo_url( str_replace( '.jpg', '-s.jpg', $file ) ) !== '' ? str_replace( '.jpg', '-s.jpg', $file ) : $file;
	if ( isset( $a['photo'] ) ) {
		$a['photo'] = $small( $a['photo'] );
	}
	$cross = static fn( int $x = LOG_BK_CROSS[0], int $y = LOG_BK_CROSS[1] ) => log_bk_cross( $x, $y );
	$title = static fn( string $t, string $class = '' ) => '<p class="m-title ' . $class . '">' . log_bk_dotted( esc_html( $t ) ) . '</p>';
	$mark  = '<span class="m-mark">' . log_logo( [ 'variant' => 'color' ] ) . '</span>';
	$foot  = static fn( int $n ) => log_bk_slide_foot( $n, 24, $a['deck'] ?? 'סיכום פעילות · יולי עד אוקטובר 2026' );
	$name  = '<p class="m-name"><b>שם פרטי ומשפחה</b><span>תפקיד בלוג</span><i class="ln ln--dot" aria-hidden="true"><i class="ln__dot"></i></i></p>';
	$three = '<ol class="m-three"><li><i>01</i><b>מתכננים.</b></li><li><i>02</i><b>מחברים.</b></li><li><i>03</i><b>מובילים.</b></li></ol>';

	$format = 'slide';
	$ground = 'day';
	switch ( $type ) {
		case 'cover':
		case 'opener':
			$ground = 'night';
			$body   = log_bk_photo( $a['photo'] ?? $small( 'aerial-night.jpg' ), '', 'bk-photo--bleed', 'dark' ) . $cross()
				. '<div class="m-body m-body--on-line">' . ( isset( $a['kicker'] ) ? '<p class="m-kicker">' . esc_html( $a['kicker'] ) . '</p>' : '' )
				. $title( $a['title'] ?? 'אנחנו הצומת', $type === 'cover' ? 'm-title--xl' : '' )
				. '<p class="m-sub">' . esc_html( $a['sub'] ?? 'הפרויקטים שלכם בשפה שמבינים.' ) . '</p></div>';
			break;
		case 'title':
			// The summary opens with what it sums up: the period, and the three numbers the deck will prove.
			$nums = '';
			foreach ( [ [ '4', 'חודשים' ], [ '22', 'מועדים' ], [ '3.7', 'פי כמה גדלו הביקורים' ] ] as [ $n, $l ] ) {
				$nums .= '<li><span>' . esc_html( $n ) . '</span><small>' . esc_html( $l ) . '</small></li>';
			}
			$body = '<div class="m-body"><p class="m-kicker">לוג · דוח רבעוני</p>' . $title( $a['title'] ?? 'סיכום פעילות', 'm-title--xl' ) . '<p class="m-period">יולי עד אוקטובר 2026</p></div><ol class="m-nums">' . $nums . '</ol>' . $foot( 1 );
			break;
		case 'agenda':
			// LOG's O as the deck's map: a quarter for each part, the part we are in orange, round whoever is presenting (LOG,
			// 14.12.2026: an empty circle is an ornament, a circle with a picture works).
			$rows = '';
			foreach ( [ [ 'מה עשינו', 'ארבעה חודשים, 22 מועדים' ], [ 'מה למדנו', 'מה עבד, ומה נשנה' ], [ 'מה הלאה', 'שלושה צעדים לרבעון הבא' ], [ 'נספחים', 'נתונים מלאים ומקורות' ] ] as $i => [ $row, $sub ] ) {
				$rows .= sprintf( '<li%s><i>%02d</i><b>%s</b><span>%s</span></li>', $i === 1 ? ' class="is-here"' : '', $i + 1, esc_html( $row ), esc_html( $sub ) );
			}
			$body = '<div class="m-body">' . $title( 'על מה נדבר', 'm-title--s' ) . '</div><div class="m-agenda">' . '<div class="m-agenda__o">' . log_bk_quarters( 2 ) . log_bk_photo( $small( 'person-6.jpg' ), '', 'm-agenda__face' ) . '</div>' . '<ol class="m-agenda__list">' . $rows . '</ol></div>' . $foot( 2 );
			break;
		case 'person':
			$body = log_bk_photo( $a['photo'] ?? $small( 'person-2.jpg' ), '', 'm-side m-side--cut' ) . '<div class="m-body m-body--side">' . $title( 'מה אנחנו עושים', 'm-title--s' ) . $three . '</div>' . $foot( 6 );
			break;
		case 'quote':
			// The quote is the slide's star: the book's quote style, large, beside a big photograph cut by the O's quarter.
			$body = log_bk_photo( $a['photo'] ?? $small( 'person-1.jpg' ), '', 'm-side m-side--end m-side--cut' ) . '<div class="m-body m-body--quote">'
				. log_bk_quote( 'תכנית טובה מתחילה בלהקשיב.', '', '', 'm-q' ) . $name . '</div>';
			break;
		case 'team':
			$people = '';
			foreach ( [ 'person-3.jpg', 'person-5.jpg', 'person-6.jpg', 'person-4.jpg' ] as $file ) {
				$people .= '<li>' . log_bk_person( $file ) . '<b>שם פרטי ומשפחה</b><span>תפקיד בלוג</span></li>';
			}
			$body = '<div class="m-body">' . $title( 'הצוות שמאחורי הפרויקטים', 'm-title--s' ) . '</div><ul class="m-team">' . $people . '</ul>' . $foot( 8 );
			break;
		case 'chart':
			$body = '<div class="m-body">' . $title( 'פי 3.7 ביקורים בחודש', 'm-title--s' ) . '</div>' . log_bk_chart() . $foot( 11 );
			break;
		case 'timeline':
			$body = '<div class="m-body">' . $title( 'ציר הזמן של הפעילות', 'm-title--s' ) . '</div>' . log_bk_timeline() . $foot( 12 );
			break;
		case 'gantt':
			$body = '<div class="m-body">' . $title( 'לוח זמנים לרבעון', 'm-title--s' ) . '</div>' . log_bk_gantt() . $foot( 18 );
			break;
		case 'toc':
			// The same rows as the table beside it: the same top, the same height, the same rules.
			$rows = '';
			foreach ( [ [ 'מה עשינו', 3 ], [ 'מה למדנו', 7 ], [ 'מה הלאה', 12 ], [ 'נספחים', 15 ] ] as $i => [ $row, $page ] ) {
				$rows .= sprintf( '<tr><th scope="row"><i>%02d</i>%s</th><td class="bk-tbl__n">%02d</td></tr>', $i + 1, esc_html( $row ), $page );
			}
			$body = '<div class="m-body">' . $title( 'תוכן', 'm-title--s' ) . '</div><table class="bk-tbl bk-tbl--toc"><thead><tr><th scope="col">חלק</th><th scope="col" class="bk-tbl__n">עמוד</th></tr></thead><tbody>' . $rows . '</tbody></table>' . $foot( 2 );
			break;
		case 'table':
			$body = '<div class="m-body">' . $title( 'הפרויקטים ברבעון', 'm-title--s' ) . '</div>' . log_bk_table( false ) . $foot( 14 );
			break;
		case 'list':
			$ground = 'night';
			$rows   = '';
			foreach ( [ 'מאשרים כיוון', 'סוגרים קווים, אייקונים וגוון האספלט', 'מעצבים את האתר והפוסטים' ] as $i => $row ) {
				$rows .= sprintf( '<li><i>%02d</i><span>%s</span></li>', $i + 1, esc_html( $row ) );
			}
			$body = log_bk_photo( $small( 'night-city.jpg' ), '', 'bk-photo--bleed', 'dark' ) . $cross() . '<div class="m-body m-body--list">' . $title( 'מה הלאה', 'm-title--xl' ) . '<ol class="m-next">' . $rows . '</ol></div>';
			break;
		case 'post-person':
			$format = 'post';
			$body   = log_bk_photo( $a['photo'] ?? 'person-4.jpg', '', 'm-top' ) . '<div class="m-panel"><i class="ln ln--dot" aria-hidden="true"><i class="ln__dot"></i></i>' . $title( 'אנחנו הצומת' ) . '<p class="m-sub">הפרויקטים שלכם בשפה שמבינים.</p></div>' . $mark;
			break;
		case 'post-place':
			$format = 'post';
			$ground = 'night';
			$body   = log_bk_photo( $small( 'aerial.jpg' ), '', 'bk-photo--bleed', 'mid' ) . $cross( 160, 1040 ) . '<div class="m-body m-body--post">' . $title( 'אנחנו הצומת' ) . '<p class="m-sub">מתכננים. מחברים. מובילים.</p></div>';
			break;
		case 'story':
			// Text in the middle third: the top and the bottom of a story belong to the app.
			$format = 'story';
			$ground = 'night';
			$body   = log_bk_photo( $small( 'night-city.jpg' ), '', 'bk-photo--bleed', 'dark' ) . $cross( 160, 1180 ) . '<div class="m-body m-body--story"><p class="m-kicker">מה בהמשך</p>' . $title( 'אנחנו הצומת' ) . '<p class="m-sub">מתכננים. מחברים. מובילים.</p></div>';
			break;
		case 'banner':
			// The banner is drawn, not photographed: the city in lines from the end side, the words at the start, one line
			// under them that ends in the dot. Nothing in the quarter where LinkedIn sets the page's logo.
			$format = 'banner';
			$ground = 'night';
			$body   = log_city( [ 'w' => 1584, 'h' => 396, 'seed' => 23, 'cols' => 22, 'rows' => 12, 'scale' => 0.62, 'theta' => 36, 'cx' => 0.36, 'cy' => 0.5, 'plan' => [ [ 9, 4 ], [ 13, 4 ], [ 13, 7 ], [ 9, 7 ] ], 'ghosts' => true, 'bound_dot' => false, 'dims' => false, 'area' => false, 'class' => 'm-city' ] )
				. '<div class="m-body m-body--banner">' . $title( 'אנחנו הצומת', 'm-title--xl' ) . '<i class="ln ln--dot" aria-hidden="true"><i class="ln__dot"></i></i><p class="m-sub">תכנון עירוני וניהול פרויקטים, מהשכונה ועד המדינה.</p></div>';
			break;
		case 'facebook':
			$format = 'facebook';
			$body   = log_bk_photo( $small( 'team.jpg' ), '', 'm-side m-side--wide' ) . '<div class="m-body m-body--fb">' . $title( 'אנחנו הצומת', 'm-title--s' ) . '<p class="m-sub">הפרויקטים שלכם בשפה שמבינים.</p></div><i class="ln ln--dot m-fb-line" aria-hidden="true"><i class="ln__dot"></i></i>' . $mark;
			break;
		case 'letter':
			// LOG's letterhead, A4: the mark at the top, the letter, and the footer: the same line as a slide's, with the
			// company's details under it instead of a page number.
			$format = 'letter';
			$body   = '<span class="m-mark m-mark--top">' . log_logo( [ 'variant' => 'color', 'tagline' => true ] ) . '</span>'
				. '<div class="m-letter"><p class="m-letter__date">6 בדצמבר 2026</p><p><b>לכבוד</b><br>מהנדסת העיר</p><p class="m-letter__re"><b>הנדון: מועד הדיון בוועדה המקומית</b></p>'
				. '<p>בהמשך לפגישה מיום 1.12, מצורף לוח הזמנים המעודכן להגשת התכנית. הדיון נקבע ל־14.1.2027, וכל המסמכים יוגשו עד 31.12.</p><p>נשמח לעמוד לרשותך בכל שאלה.</p><p class="m-letter__sign"><b>שם פרטי ומשפחה</b><br>מנהל.ת פרויקט, לוג</p></div>'
				. '<div class="m-foot m-foot--letter"><span>לוג - ניהול פרוייקטים בע"מ</span><span>רח\' הארבעה 18 א\', תל אביב-יפו</span><span dir="ltr">03-5121551</span><span dir="ltr">info@log-pm.co.il</span><span dir="ltr">log-pm.co.il</span></div>';
			break;
		default:
			$body = '';
	}

	return sprintf(
		'<div class="bk-mini bk-mini--%1$s bk-mini--%2$s mt-%3$s" style="--s:%4$s" role="img" aria-label="%5$s">%6$s</div>',
		esc_attr( $format ),
		esc_attr( $ground ),
		esc_attr( $type ),
		esc_attr( (string) $scale ),
		esc_attr( $a['label'] ?? 'דוגמה' ),
		$body
	);
}
