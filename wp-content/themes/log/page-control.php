<?php
/**
 * The control company (spec v6 §11): LOG's second world, kept apart from project management.
 * No photographs and no film: LOG asked for a page of its own, plain and informative, told in drawings (24.12.2026).
 * One drawing stays beside the words from the opening through what the company does and its three roles, and changes
 * with them (src/control/control.js); the method is four small drawings of the same dots.
 * Blocks: opening, what it does, three roles and the bodies round the table, method, team (unit "חברת הבקרה"), numbers
 * (approved control data only), professional items (knowledge marked "קשור לבקרה"). The footer's call is the page's
 * contact, and carries the control topic to the form.
 * Nothing here comes from the projects data, and control data never reaches the projects map.
 * The way back to project management is the twin button.
 */
get_header();
the_post();

$roles = log_control_roles(); // shared with the home page's chapter (inc/helpers.php)
$method = log_rows( 'method', [
	[ 'name' => 'איסוף', 'text' => 'נתונים מהרשויות, מהמינהלות ומהמערכות הממשלתיות.' ],
	[ 'name' => 'טיוב ובקרה', 'text' => 'אימות, השלמה ואחידות של כל רשומה.' ],
	[ 'name' => 'זיהוי מגמות וחסמים', 'text' => 'מה מתקדם, מה נתקע, ואיפה.' ],
	[ 'name' => 'החזרת תובנות', 'text' => 'ממצאים והמלצות לרשות ולמשרדי הממשלה.' ],
] );
$numbers  = array_filter( log_rows( 'numbers', [] ), static fn( $n ) => ! empty( $n['value'] ) && ! empty( $n['approved'] ) ); // approved control data only
$partners = array_filter( array_map( 'trim', preg_split( '/\r\n|\r|\n/', log_text( 'partners', "הרשות הממשלתית להתחדשות עירונית\nמינהלות להתחדשות עירונית\nמוסדות תכנון\nמשרדי ממשלה" ) ) ) );
$round    = count( $roles ) >= 3 && in_array( count( $partners ), [ 3, 4, 5 ], true ); // the third role seats three to five of them round the table, by name on every window; otherwise they stand as a list

$unit = get_term_by( 'slug', 'control', 'log_unit' );
$team = $unit ? new WP_Query( [
	'post_type'      => 'log_person',
	'posts_per_page' => -1,
	'orderby'        => 'menu_order title',
	'order'          => 'ASC',
	'no_found_rows'  => true,
	'tax_query'      => [ [ 'taxonomy' => 'log_unit', 'terms' => $unit->term_id ] ],
] ) : null;
$items = new WP_Query( [
	'post_type'      => 'log_knowledge',
	'posts_per_page' => 6,
	'no_found_rows'  => true,
	'meta_query'     => [ [ 'key' => 'is_control', 'value' => '1' ] ],
] );
?>
<div class="control-story is-plain" style="--beats: <?php echo max( 1, count( $roles ) ); ?>">
	<script>document.currentScript.parentElement.classList.remove('is-plain')</script><?php // without scripts the words stand alone, in order ?>

	<div class="control-story__text">
		<?php
		get_template_part( 'template-parts/opener', null, [
			'title' => log_title( log_text( 'hero_title', 'חברת הבקרה' ), true ),
			'n'     => '', // the country stands where a page's number does
			'class' => 'opener--tall',
			'body'  => static function () {
				?><p class="opener__lede"><?php echo esc_html( log_text( 'hero_eyebrow', 'לוג היא חברת הבקרה של הרשות הממשלתית להתחדשות עירונית.' ) ); ?></p><?php
			},
		] );
		?>

		<section class="control-what" data-section="what">
			<h2 class="section__title"><?php echo log_title( log_text( 'what_title', 'מה הפעילות' ) ); ?></h2>
			<div class="section__prose">
				<?php if ( get_the_content() ) : the_content(); else : ?>
					<p>כחברת הבקרה, לוג מלווה את פרויקטי הפינוי-בינוי בכל הארץ ומחזיקה עבור הרשות את תמונת המצב הלאומית.</p>
					<p>ההחלטות של הרשות נשענות על הנתונים האלה: איפה להשקיע, מה לקדם, ואיפה צריך להתערב.</p>
				<?php endif; ?>
			</div>
		</section>

		<section class="control-roles" data-section="roles">
			<div class="control-roles__panel">
				<h2 class="section__title"><?php echo log_title( log_text( 'roles_title', 'שלושה תפקידים' ) ); ?></h2>
				<ol class="control-roles__list">
					<?php foreach ( array_values( $roles ) as $k => $r ) : ?>
						<li class="control-role" style="--k: <?php echo (int) $k; ?>"><h3><?php echo esc_html( $r['name'] ?? '' ); ?></h3><p><?php echo esc_html( $r['text'] ?? '' ); ?></p></li>
					<?php endforeach; ?>
				</ol>
			</div>
		</section>
	</div>

	<?php // The drawing. The bodies are words, so they stand in the page; the canvas only puts them round the table. ?>
	<div class="control-stage">
		<canvas class="control-stage__canvas" aria-hidden="true"></canvas>
		<div class="control-stage__box" aria-hidden="true"></div>
		<?php if ( $round ) : ?>
			<div class="control-bodies">
				<h2 class="screen-reader-text"><?php echo esc_html( log_text( 'partners_title', 'שותפי העבודה' ) ); ?></h2>
				<ul><?php foreach ( $partners as $p ) : ?><li><?php echo esc_html( $p ); ?></li><?php endforeach; ?></ul>
			</div>
		<?php endif; ?>
		<p class="control-stage__key" aria-hidden="true"><span class="control-stage__on">מתקדם</span><span class="control-stage__off">נתקע</span><span class="control-stage__with"><?php echo esc_html( log_text( 'partners_title', 'שותפי העבודה' ) ); ?></span><span class="control-stage__log">לוג</span><span><i>התרשים</i> להמחשה</span></p>
	</div>
</div>

<section class="section section--method section--wide" data-section="method">
	<div class="container">
		<h2 class="section__title"><?php echo log_title( log_text( 'method_title', 'שיטת העבודה' ) ); ?></h2>
		<ol class="method">
			<?php foreach ( array_slice( $method, 0, 4 ) as $i => $m ) : ?>
				<li class="method__step"><?php get_template_part( 'template-parts/figure-method', null, [ 'step' => $i ] ); ?><h3><?php echo esc_html( $m['name'] ?? '' ); ?></h3><p><?php echo esc_html( $m['text'] ?? '' ); ?></p></li>
			<?php endforeach; ?>
		</ol>
	</div>
</section>

<?php if ( $team && $team->have_posts() ) : ?>
	<section class="section section--team section--wide" data-section="team">
		<div class="container">
			<h2 class="section__title"><?php echo log_title( log_text( 'team_title', 'הצוות' ) ); ?></h2>
			<div class="people">
				<?php while ( $team->have_posts() ) : $team->the_post(); get_template_part( 'template-parts/card-person' ); endwhile; wp_reset_postdata(); ?>
			</div>
		</div>
	</section>
<?php endif; ?>

<?php if ( $numbers ) : ?>
	<section class="section section--numbers section--wide" data-section="numbers">
		<div class="container">
			<h2 class="section__title"><?php echo log_title( log_text( 'numbers_title', 'במספרים' ) ); ?></h2>
			<dl class="numbers">
				<?php foreach ( $numbers as $n ) : ?>
					<div><dd><?php echo log_number( $n['value'] ); ?></dd><dt><?php echo esc_html( $n['label'] ?? '' ); ?><?php if ( ! empty( $n['updated'] ) ) : ?> <small>נכון ל-<?php echo esc_html( wp_date( 'n/Y', strtotime( $n['updated'] ) ) ); ?></small><?php endif; ?></dt></div>
				<?php endforeach; ?>
			</dl>
		</div>
	</section>
<?php endif; ?>

<?php if ( $items->have_posts() ) : ?>
	<section class="section section--items section--wide" data-section="items">
		<div class="container">
			<h2 class="section__title"><?php echo log_title( log_text( 'items_title', 'פריטים מקצועיים' ) ); ?></h2>
			<div class="grid grid--knowledge">
				<?php while ( $items->have_posts() ) : $items->the_post(); get_template_part( 'template-parts/card-knowledge' ); endwhile; wp_reset_postdata(); ?>
			</div>
		</div>
	</section>
<?php endif; ?>

<?php if ( $partners && ! $round ) : ?>
	<section class="section section--partners" data-section="partners">
		<div class="container">
			<h2 class="section__title"><?php echo log_title( log_text( 'partners_title', 'שותפי העבודה' ) ); ?></h2>
			<ul class="partners-row"><?php foreach ( $partners as $p ) : ?><li><?php echo esc_html( $p ); ?></li><?php endforeach; ?></ul>
		</div>
	</section>
<?php endif; ?>
<?php get_footer();
