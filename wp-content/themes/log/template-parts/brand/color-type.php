<?php
/**
 * Chapters 06 and 07: colour, then type, numbers, the grid and the footer. Nothing here holds a colour value: swatches and contrast
 * ratios are read from the theme's custom properties by src/brand/main.js. Change a token, and these sheets follow.
 */

// [ text token, ground token, the pair's name, what it is for ].
$pairs = [
	[ 'ink', 'paper', 'דיו על נייר', 'טקסט, ברירת המחדל' ],
	[ 'night-ink', 'night', 'נייר על אספלט', 'טקסט הפוך' ],
	[ 'sign-ink', 'works', 'אספלט על כתום', 'תיבה כתומה עם טקסט כהה' ],
	[ 'works', 'night', 'כתום על אספלט', 'הדגשה על רקע כהה' ],
	[ 'slate', 'paper', 'אפור כהה על נייר', 'טקסט משני' ],
	[ 'night-muted', 'night', 'אפור על אספלט', 'טקסט משני על כהה' ],
	[ 'works', 'paper', 'כתום על נייר', 'לא משתמשים: כתום כטקסט רק על כהה' ],
	[ 'paper', 'works', 'נייר על כתום', 'לא משתמשים: נייר על כתום לא נקרא' ],
];

// The scale: four sizes on the site (src/styles/base.css), one row per role, the sample at its size on the site, then where it is set and
// at what size in each format. [ tag, job, sample, row, face, leading and tracking, site (desktop · phone), slide 1280, post 1080 ].
$scale = [
	[ 'כותרת', 'H1, H2', 'אנחנו הצומת.', 'h1', 'Rubik Black 900', 'שורה 0.92 · ריווח ‎-1%', '56 · 36', '57', '72' ],
	[ 'כותרת משנה', 'H3, H4', 'הפרויקטים שלכם בשפה שמבינים.', 'h3', 'Assistant SemiBold 600', 'שורה 1.15', '28 · 24', '30', '40' ],
	[ 'גוף', 'טקסט רץ, כפתור', 'כותרת קצרה, ומשפט אחד שמסביר אותה.', 'body', 'Assistant Regular 400', 'שורה 1.6', '20 · 18', '18 עד 22', '30' ],
	[ 'תווית', 'פרק, ראש טבלה', '07 · טיפוגרפיה וגריד', 'label', 'Assistant SemiBold 600', 'שורה 1.2', '16', '17', '26' ],
	[ 'כיתוב', 'מקור והערה', 'מקור: דוח תנועת הגולשים באתר לוג.', 'cap', 'Assistant Regular 400', 'שורה 1.4', '16', '14', '24' ],
	[ 'מספר', 'נתון גדול', '3,107', 'fig', 'Assistant Light 300', 'ריווח ‎-2%', '56 · 36', '', '' ],
];

$formats = [
	[ 'slide', 'שקף · 1280 על 720', 'שוליים 67 מימין ומשמאל. תווית בגובה 29, כותרת בגובה 68, קו פוטר בגובה 672.' ],
	[ 'square', 'ריבוע · 1080 על 1080', 'שוליים 80 מכל צד.' ],
	[ 'post', 'פוסט · 1080 על 1350', 'שוליים 80 מכל צד.' ],
	[ 'story', 'סטורי · 1080 על 1920', 'שוליים 80. בלי טקסט בשליש התחתון.' ],
];

// The chapter's moment (LOG, 2.12.2026: one per chapter): the palette found in the street. Each colour is sampled where
// it lies in the aerial, and its line runs from there to the edge and into its row. The orange is the one thing drawn
// on the photograph: the ring round the roundabout, the O in the street. Positions are in the photograph's own units
// (742 wide, 720 high, as it sits on the sheet). [ token, name, share of a page, what it is in the street, x, y ].
$street = [
	[ 'works', 'כתום', 5, 'הנקודה שעליה מדברים. אחת בעמוד.', 501, 330 ],
	[ 'night', 'אספלט', 22, 'הכביש, בלילה. רקע כהה, כותרות וקווים.', 345, 410 ],
	[ 'paper', 'נייר', 62, 'המדרכה. הרקע הבהיר.', 108, 490 ],
	[ 'rule', 'אפורים', 11, 'הבטון ואבן השפה. עמודות, מספור, טקסט משני.', 225, 570 ],
];
?>
<?php log_bk_open( '06', 'צבע מהרחוב', 'bk-street', 'night' ); ?>
	<figure class="bk-street__fig">
		<?php echo log_bk_photo( 'aerial.jpg', 'צילום אוויר של כיכר וכבישים שנפגשים בה. על הכיכר עיגול כתום, ועל הכביש, המדרכה והבטון נקודות בצבעי השפה.', 'bk-street__photo' ); // phpcs:ignore WordPress.Security.EscapeOutput ?>
		<span class="bk-street__ring" style="--x: 444; --y: 305; --r: 62" aria-hidden="true"></span>
		<?php foreach ( $street as [ $tok, , , , $x, $y ] ) : ?>
			<i class="bk-street__dot" style="--x: <?php echo (int) $x; ?>; --y: <?php echo (int) $y; ?>; --c: var(--<?php echo esc_attr( $tok ); ?>)" aria-hidden="true"></i>
		<?php endforeach; ?>
	</figure>
	<?php foreach ( $street as [ , , , , $x, $y ] ) : ?>
		<i class="bk-street__lead" style="--x: <?php echo (int) $x; ?>; --y: <?php echo (int) $y; ?>" aria-hidden="true"></i>
	<?php endforeach; ?>
	<?php log_bk_head( '06', 'צבע מהרחוב', 'כל צבע בשפה נמצא בעיר. אספלט, נייר ובטון בונים את העמוד. הכתום מסמן את הנקודה שעליה מדברים.' ); ?>
	<ol class="bk-street__rows">
		<?php foreach ( $street as [ $tok, $name, $share, $where, , $y ] ) : ?>
			<li style="--y: <?php echo (int) $y; ?>; --c: var(--<?php echo esc_attr( $tok ); ?>)">
				<i class="bk-street__chip" aria-hidden="true"></i>
				<b class="bk-street__share"><?php echo (int) $share; ?><small>%</small></b>
				<h3><?php echo esc_html( $name ); ?></h3>
				<p><?php echo esc_html( $where ); ?></p>
			</li>
		<?php endforeach; ?>
	</ol>
<?php log_bk_close(); ?>

<?php log_bk_open( '06', 'כתום אחד', 'bk-colors bk-page--hold' ); ?>
	<?php log_bk_head( '06', 'כתום אחד', 'אספלט, נייר ואפורים בונים את העמוד. הכתום מסמן דבר אחד: מה שחשוב עכשיו.' ); ?>
	<div class="bk-bands">
		<?php
		log_bk_band( 'night', 'night-ink', 22, 'אספלט', 'רקע כהה, כותרות, קווים' );
		log_bk_band( 'paper', 'ink', 62, 'נייר', 'רקע בהיר' );
		log_bk_band( 'works', 'sign-ink', 5, 'כתום', 'הדבר האחד שחשוב' );
		log_bk_band( 'works-light', 'sign-ink', 2, 'כתום בהיר', 'עמודות בגרף, תגית שנייה' );
		log_bk_band( 'rule', 'ink', 6, 'אפור', 'עמודות, מספור, קווים' );
		log_bk_band( 'slate', 'night-ink', 3, 'אפור כהה', 'גוף טקסט, כיתובים' );
		?>
	</div>
	<div class="bk-colors__foot">
		<div class="bk-ratio">
			<h3>יחס בעמוד</h3>
			<p class="bk-ratio__bar" aria-hidden="true"><i style="--w: 62; --c: var(--paper-2)"></i><i style="--w: 22; --c: var(--night)"></i><i style="--w: 11; --c: var(--rule)"></i><i style="--w: 5; --c: var(--works)"></i></p>
			<p class="bk-ratio__names" aria-hidden="true"><span style="--w: 62">נייר</span><span style="--w: 22">אספלט</span><span style="--w: 11">אפורים</span><span style="--w: 5">כתום</span></p>
			<p class="bk-nightfam__text">שני גוני נייר: <span data-token-value="--paper-2"></span> לשקף ולעמוד בספר, <span data-token-value="--paper"></span> לעמודי האתר.</p>
		</div>
		<div class="bk-nightfam">
			<h3>אספלט בלילה</h3>
			<?php // Each shade with its name, its value (read from the live tokens) and its job. ?>
			<ol class="bk-nightfam__chips">
				<?php foreach ( [ [ 'night-deep', 'לילה', 'מאחורי הכול' ], [ 'night', 'אספלט', 'הרקע' ], [ 'night-2', 'משטח', 'כרטיס, פאנל' ], [ 'night-line', 'קו', 'קווים על כהה' ], [ 'night-muted', 'ערפל', 'טקסט משני' ] ] as [ $tok, $name, $job ] ) : ?>
					<li style="--c: var(--<?php echo esc_attr( $tok ); ?>)"><i aria-hidden="true"></i><b><?php echo esc_html( $name ); ?></b><span data-token-value="--<?php echo esc_attr( $tok ); ?>"></span><small><?php echo esc_html( $job ); ?></small></li>
				<?php endforeach; ?>
			</ol>
			<p class="bk-nightfam__text">האספלט של לוג הוא נייבי: כביש בלילה. סביבו משפחה אחת של גוונים, למפה, לחברת הבקרה ולפוטר.</p>
		</div>
	</div>
<?php log_bk_close(); ?>

<?php log_bk_open( '06', 'חוקיות צבעים', 'bk-contrast' ); ?>
	<?php log_bk_head( '06', 'חוקיות צבעים', 'יחסי הניגודיות מחושבים מהצבעים עצמם, בזמן אמת, לפי WCAG 2.1. מתחת ליחס 4.5 לא משתמשים לטקסט.' ); ?>
	<table class="bk-table bk-contrast__table">
		<tbody>
			<?php foreach ( $pairs as [ $fg, $bg, $name, $use ] ) : ?>
				<tr>
					<td><span class="bk-contrast__chip" style="color: var(--<?php echo esc_attr( $fg ); ?>); background: var(--<?php echo esc_attr( $bg ); ?>)" aria-hidden="true">אבג</span></td>
					<th scope="row"><?php echo esc_html( $name ); ?></th>
					<td class="bk-contrast__ratio" data-ratio="--<?php echo esc_attr( "$fg --$bg" ); ?>"></td>
					<td class="bk-contrast__verdict" data-verdict></td>
					<td><?php echo esc_html( $use ); ?></td>
				</tr>
			<?php endforeach; ?>
		</tbody>
	</table>
<?php log_bk_close(); ?>

<?php log_bk_open( '07', 'שתי משפחות', 'bk-type' ); ?>
	<?php log_bk_head( '07', 'שתי משפחות', 'Rubik Black לכותרת, Assistant לכל השאר. ארבעה גדלים באתר, לא יותר. הדגשה בכתום רק על מילה אחת.' ); ?>
	<?php // One table for the whole scale, so every level and every format read along the same lines. ?>
	<table class="bk-scale">
		<thead><tr><th scope="col">רמה</th><th scope="col">דוגמה, בגודל שלה באתר</th><th scope="col">משקל</th><th scope="col">אתר</th><th scope="col">שקף</th><th scope="col">פוסט</th></tr></thead>
		<tbody>
			<?php foreach ( $scale as [ $tag, $job, $sample, $row, $face, $set, $site, $slide, $post ] ) : ?>
				<tr class="bk-scale__row bk-scale__row--<?php echo esc_attr( $row ); ?>">
					<th scope="row" class="bk-scale__tag"><b><?php echo esc_html( $tag ); ?></b><span><?php echo esc_html( $job ); ?></span></th>
					<td class="bk-scale__sample"><?php echo esc_html( $sample ); ?></td>
					<td class="bk-scale__spec"><b dir="ltr"><?php echo esc_html( $face ); ?></b><span><?php echo esc_html( $set ); ?></span></td>
					<td class="bk-scale__n" data-label="אתר"><?php echo esc_html( $site ); ?></td>
					<?php if ( $slide === '' ) : // a big number has one style and no fixed size (the next sheet) ?>
						<td class="bk-scale__n" data-label="שקף ופוסט" colspan="2">לפי המקום</td>
					<?php else : ?>
						<td class="bk-scale__n" data-label="שקף"><?php echo esc_html( $slide ); ?></td>
						<td class="bk-scale__n" data-label="פוסט"><?php echo esc_html( $post ); ?></td>
					<?php endif; ?>
				</tr>
			<?php endforeach; ?>
		</tbody>
	</table>
<?php log_bk_close(); ?>

<?php log_bk_open( '07', 'מספרים', 'bk-numbers' ); ?>
	<?php log_bk_head( '07', 'מספרים', 'למספר יש סגנון אחד בכל מקום: Assistant דק, ספרות ברוחב קבוע. הגודל משתנה, הסגנון לא.' ); ?>
	<ol class="bk-numbers__row">
		<li>
			<div class="bk-numbers__spec bk-numbers__spec--big" aria-hidden="true"><b>3.7</b><span>פי כמה גדלו הביקורים באתר</span></div>
			<h3>מספר גדול</h3><p>המספר שהשקף מוכיח. מספר אחד בשקף, והמילים שלו קטנות מתחתיו.</p>
			<p class="bk-also"><b>יחידות</b> אחרי המספר, בגופן הטקסט ובגודל קטן: 323 דונם, 710 מ'.</p>
		</li>
		<li>
			<ol class="bk-numbers__spec bk-numbers__spec--list" aria-hidden="true"><li><i>01</i>מתכננים</li><li><i>02</i>מחברים</li><li class="is-on"><i>03</i>מובילים</li></ol>
			<h3>מספור</h3><p>שתי ספרות, תמיד. באפור, כדי שהשם יוביל. הכתום רק על השורה שבה אנחנו.</p>
			<p class="bk-also"><b>משקל</b> דק (Light) מ־20 פיקסלים ומעלה. מספר קטן יותר במשקל רגיל, כי קו דק נעלם בקטן.</p>
		</li>
		<li>
			<table class="bk-numbers__spec bk-numbers__spec--table" aria-hidden="true"><tr><th>בת ים</th><td>1,410</td></tr><tr><th>אילת</th><td>395</td></tr><tr><th>חצור הגלילית</th><td>120</td></tr></table>
			<h3>בטבלה</h3><p>מיושרים לסוף העמודה, כדי שהאחדות יעמדו זו מתחת לזו. פסיק באלפים.</p>
			<p class="bk-also"><b>ספרות</b> ברוחב קבוע בכל מקום, כדי שמספרים לא יזוזו בטבלה ובספירה.</p>
		</li>
		<li>
			<div class="bk-numbers__spec bk-numbers__spec--axis" aria-hidden="true"><i></i><span style="--at:0">0</span><span style="--at:1">500</span><span style="--at:2">1,000</span><span style="--at:3">1,500</span></div>
			<h3>על ציר</h3><p>קטנים, באפור, על השנתות. עגולים: 500 ולא 487.</p>
			<p class="bk-also"><b>בלי מקף</b> לפני מספר בעברית. טווח: "יולי עד אוקטובר", לא "יולי-אוקטובר".</p>
		</li>
	</ol>
<?php log_bk_close(); ?>

<?php log_bk_open( '07', 'כולם מתחילים באותה נקודה', 'bk-grid' ); ?>
	<?php log_bk_head( '07', 'כולם מתחילים באותה נקודה', 'בשקף: כל כותרת, תווית ומשפט משנה מיושרים לאותו קו מימין. המרווחים ביניהם שווים.' ); ?>
	<div class="bk-grid__cols">
		<figure class="bk-grid__sheet" aria-label="שקף עם מידות הגריד">
			<i class="bk-grid__margin bk-grid__margin--start" aria-hidden="true"></i><i class="bk-grid__margin bk-grid__margin--end" aria-hidden="true"></i>
			<p class="bk-grid__label" style="--y: 29"><span>תווית פרק</span><b>29</b></p>
			<p class="bk-grid__title" style="--y: 68"><span>כותרת השקף<i class="bk-dot">.</i></span><b>68</b></p>
			<p class="bk-grid__sub" style="--y: 143"><span>משפט משנה</span><b>143</b></p>
			<p class="bk-grid__content">תוכן</p>
			<p class="bk-grid__foot" style="--y: 672"><b>672</b></p>
			<p class="bk-grid__m bk-grid__m--start" aria-hidden="true">67</p><p class="bk-grid__m bk-grid__m--end" aria-hidden="true">67</p>
		</figure>
		<?php
		log_bk_rules( [
			[ 'שוליים', '67 פיקסלים מימין ומשמאל בקנבס 1280. כל טקסט מתחיל מהקו הימני.' ],
			[ 'שקף תוכן', 'תווית פרק בגובה 29, כותרת בגובה 68, משפט משנה בגובה 143. אותו מרחק בין השורות.' ],
			[ 'פתיחת פרק', 'התווית, הכותרת והמספר הגדול יושבים על אותו קו אופקי. הקו כתום מהקצה השמאלי ועד נקודת המפגש, ואפור משם ימינה.' ],
			[ 'שורות עם מספר', 'המספר והכותרת ממורכזים זה לזה ובאמצע הרווח שבין שני קווים.' ],
			[ 'מתי רואים את הגריד', 'בשקף כהה: הצלב, קו אנכי ב־139 ואופקי ב־588, ונקודה כתומה במפגש. בשקף בהיר: רק קו הפוטר ב־672. בשום מקום אחר הגריד לא מצויר.' ],
		] );
		?>
	</div>
<?php log_bk_close(); ?>

<?php log_bk_open( '07', 'אותו גריד בכל פורמט', 'bk-formats' ); ?>
	<?php log_bk_head( '07', 'אותו גריד בכל פורמט', 'שוליים קבועים. כותרת, תווית ומשפט משנה מתחילים בפינה הימנית העליונה שלהם, והלוגו בשמאלית התחתונה.' ); ?>
	<ul class="bk-formats__row">
		<?php foreach ( $formats as [ $format, $name, $text ] ) : ?>
			<li>
				<div class="bk-format bk-format--<?php echo esc_attr( $format ); ?>" aria-hidden="true"><i class="bk-format__margin"></i><b>כותרת<span class="bk-dot">.</span></b><?php echo log_logo( [ 'variant' => 'color' ] ); // phpcs:ignore WordPress.Security.EscapeOutput ?></div>
				<h3><?php echo esc_html( $name ); ?></h3><p><?php echo esc_html( $text ); ?></p>
			</li>
		<?php endforeach; ?>
	</ul>
<?php log_bk_close(); ?>

<?php log_bk_open( '07', 'פוטר', 'bk-footer' ); ?>
	<?php log_bk_head( '07', 'פוטר', 'כל שקף נסגר בקו אחד בגובה 672. הוא נפתח בכתום קצר, ומתחתיו כתוב איפה אנחנו.' ); ?>
	<ul class="bk-footers">
		<li>
			<?php echo log_bk_mini( 'agenda', 0.515, [ 'label' => 'שקף עם הפוטר' ] ); // phpcs:ignore WordPress.Security.EscapeOutput ?>
		</li>
		<li><?php echo log_bk_mini( 'letter', 0.33, [ 'label' => 'נייר מכתבים' ] ); // phpcs:ignore WordPress.Security.EscapeOutput ?></li>
		<li class="bk-footers__text">
			<h3>שקף</h3><p>הקו מקצה לקצה. מתחתיו, מימין: רבע ה־O של החלק, מספר השקף מתוך הסך ושם המצגת. הלוגו משמאל.</p>
			<h3>הכתום</h3><p>קצר, ותמיד באותו אורך: מהקצה הימני ועד סוף מספר השקף. לא מתארך, כדי שלא יתחרה בתוכן.</p>
			<h3>נייר מכתבים</h3><p>אותו קו, ומתחתיו פרטי החברה במקום מספר העמוד.</p>
		</li>
	</ul>
<?php log_bk_close(); ?>

<?php log_bk_open( '07', 'השקף שממנו לומדים', 'bk-model' ); ?>
	<?php log_bk_head( '07', 'השקף שממנו לומדים', '"מה הלאה" הוא המודל לשקף רשימה על צילום: קו אנכי אחד, שורות שוות ושלושה משקלים.' ); ?>
	<div class="bk-model__cols">
		<?php echo log_bk_mini( 'list', 0.56, [ 'label' => 'שקף "מה הלאה"' ] ); // phpcs:ignore WordPress.Security.EscapeOutput ?>
		<?php
		log_bk_rows( [
			[ 'קו אנכי אחד', 'בהיר ודק, עובר את כל העמוד. קו התחתית כתום עד החיתוך, ובו הנקודה.' ],
			[ 'שורות שוות', 'אותו מרווח בין הקווים. המספר והטקסט ממורכזים ביניהם.' ],
			[ 'נקודת התחלה אחת', 'כל הטקסטים מתחילים באותו קו, באותו מרחק מהמספר.' ],
			[ 'שלושה משקלים', 'כותרת כבדה, טקסט רגיל, מספרים דקים. לא יותר.' ],
			[ 'קווים בין השוליים', 'השורות נגמרות בשוליים. רק קו התחתית רץ מקצה לקצה.' ],
		], 'bk-rows--tight' );
		?>
	</div>
<?php log_bk_close(); ?>

<?php log_bk_open( '07', 'תוכן וטבלה', 'bk-templates' ); ?>
	<?php log_bk_head( '07', 'תוכן וטבלה', 'שתי תבניות, גיאומטריה אחת: אותו גובה פתיחה, אותו גובה שורה, אותם קווים. שימו אותן זו ליד זו והקווים ימשיכו.' ); ?>
	<ul class="bk-minis bk-minis--2 bk-templates__pair">
		<li><?php echo log_bk_mini( 'toc', 0.4375, [ 'label' => 'שקף תוכן עניינים' ] ); // phpcs:ignore WordPress.Security.EscapeOutput ?><h3>תוכן עניינים</h3><p>מספר דק באפור, שם החלק מודגש, העמוד בסוף השורה.</p></li>
		<li><?php echo log_bk_mini( 'table', 0.4375, [ 'label' => 'שקף טבלה' ] ); // phpcs:ignore WordPress.Security.EscapeOutput ?><h3>טבלה</h3><p>כותרות מודגשות על קו כהה. שורה אחת מודגשת ברקע כתום בהיר. השלב ברבעי ה־O. הנתונים לדוגמה בלבד.</p></li>
	</ul>
<?php log_bk_close(); ?>
