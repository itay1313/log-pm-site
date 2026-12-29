<?php
/**
 * /projects (spec v6 §9), in night from end to end like the home page (LOG, 24.12.2026). Two views of the same projects:
 * the gallery (opening, featured projects, all projects) and the map, which is the home page's own map and fills the
 * window. One row of plain words stands at the foot of the opening and stays under the header: free search on one side; the two views,
 * plan type, planning status and client on the other (src/projects.js).
 * State lives in the query string: ?q=&type=&stage=&client=&view=map&p={slug}. A link may also carry ?domain= or ?area= (the
 * home page's practice areas do) or ?authority=: they stand beside the search as words that can be taken off.
 * Featured projects first, then newest; 24 cards, then "טעינת עוד". National plans have no pin: they're listed under the map.
 */
get_header();
?>
<div class="projects" id="projects">
<?php
get_template_part( 'template-parts/opener', null, [
	'class' => 'opener--finder',
	'title' => log_title( log_text( 'projects_title', 'הפרויקטים שלנו', 'option' ) ),
	'body'  => static function () {
		// The first paragraph of LOG's text: the page says one thing before the list.
		?><p class="opener__lede"><?php echo esc_html( trim( (string) preg_split( '/\R\s*\R/u', trim( log_text( 'projects_lede', 'לוג מנהלת ומקדמת תכניות בכל קנה מידה: התחדשות עירונית, תכניות מתאר ותכניות מפורטות, ברשויות בכל הארץ.', 'option' ) ) )[0] ) ); ?></p><?php
	},
	'count' => [ count( log_public_projects() ), 'פרויקטים' ],
] );
$public   = log_projects_in_order();
$featured = array_slice( array_values( array_filter( $public, static fn( $p ) => log_field( 'featured', $p->ID ) && log_project_has_page( $p->ID ) ) ), 0, 6 );
$national = array_values( array_filter( $public, static fn( $p ) => (bool) log_field( 'is_national', $p->ID ) ) );

if ( $public ) : ?>
	<div class="finder-dock">
		<form class="finder container" id="projects-finder" role="search" aria-label="חיפוש וסינון פרויקטים" action="<?php echo esc_url( get_post_type_archive_link( 'log_project' ) ); ?>">
			<div class="finder__find">
				<label class="finder__search">
					<i class="icon icon--search" aria-hidden="true"></i>
					<span class="screen-reader-text">חיפוש חופשי: פרויקט, עיר, רשות או לקוח</span>
					<input type="search" name="q" placeholder="חיפוש חופשי" autocomplete="off" enterkeyhint="search">
				</label>
				<?php
				// What a link brought with it and the row has no list for: a word that comes off with a press.
				$tags = [ 'area' => log_map_areas() ];
				foreach ( [ 'domain' => 'log_domain', 'authority' => 'log_authority' ] as $param => $tax ) {
					$terms          = get_terms( [ 'taxonomy' => $tax, 'hide_empty' => true ] );
					$terms          = is_array( $terms ) ? $terms : [];
					$tags[ $param ] = array_combine( array_map( static fn( $t ) => rawurldecode( $t->slug ), $terms ), array_map( static fn( $t ) => html_entity_decode( $t->name, ENT_QUOTES, 'UTF-8' ), $terms ) );
				}
				foreach ( $tags as $param => $names ) :
					?>
					<button type="button" class="finder__tag" data-param="<?php echo esc_attr( $param ); ?>" data-names="<?php echo esc_attr( wp_json_encode( $names, JSON_UNESCAPED_UNICODE ) ); ?>" hidden><span></span></button>
				<?php endforeach; ?>
				<p class="finder__count" aria-live="polite"></p>
				<button type="button" class="finder__clear" hidden>ניקוי</button>
			</div>
			<div class="finder__side">
				<div class="finder__view" role="group" aria-label="תצוגה">
					<button type="button" data-view="map" aria-pressed="false">מפה</button>
					<button type="button" data-view="grid" aria-pressed="true">גלריה</button>
				</div>
				<button type="button" class="finder__open" aria-expanded="false" aria-controls="finder-picks">סינון</button>
				<div class="finder__picks" id="finder-picks">
					<?php foreach ( log_project_filters( $public ) as $param => $f ) : // the word stays; the list opens from it ?>
						<label class="finder__pick"><span><?php echo esc_html( $f['label'] ); ?></span><b></b>
							<select name="<?php echo esc_attr( $param ); ?>" aria-label="<?php echo esc_attr( $f['label'] ); ?>">
								<option value=""><?php echo esc_html( $f['all'] ); ?></option>
								<?php foreach ( $f['options'] as $o ) : ?>
									<option value="<?php echo esc_attr( $o['value'] ); ?>" data-count="<?php echo (int) $o['count']; ?>"><?php echo esc_html( $o['name'] ); ?></option>
								<?php endforeach; ?>
							</select>
						</label>
					<?php endforeach; ?>
				</div>
			</div>
		</form>
	</div>
<?php endif;

if ( count( $featured ) >= 1 ) : ?>
	<section class="container featured" id="projects-featured" aria-labelledby="featured-title">
		<header class="featured__head">
			<h2 class="featured__title" id="featured-title"><?php echo log_title( log_text( 'featured_title', 'פרויקטים נבחרים', 'option' ) ); ?></h2>
			<?php echo log_standin_note( wp_list_pluck( $public, 'ID' ) ); // phpcs:ignore WordPress.Security.EscapeOutput -- escaped in log_standin_note() ?>
		</header>
		<div class="featured__grid">
			<?php foreach ( $featured as $i => $post ) : setup_postdata( $post ); // template scope is global scope
				get_template_part( 'template-parts/card-project', null, [ 'featured' => $i ? 'row' : 'lead' ] );
			endforeach; wp_reset_postdata(); ?>
		</div>
	</section>
<?php endif; ?>
<?php if ( $public ) : ?>
	<section class="hero hero--projects" id="projects-map" aria-label="מפת הפרויקטים" hidden>
		<?php get_template_part( 'template-parts/map' ); ?>
	</section>
<?php endif; ?>

<div class="container projects-list">
	<?php if ( $public ) : // a search puts the featured ones away, and their line about the pictures with them: the list has its own for then ?>
		<?php echo log_standin_note( wp_list_pluck( $public, 'ID' ), $featured ? 'standin-note--list' : '' ); // phpcs:ignore WordPress.Security.EscapeOutput -- escaped in log_standin_note() ?>
		<h2 class="screen-reader-text">כל הפרויקטים</h2>
		<div class="grid grid--projects" id="projects-grid">
			<?php foreach ( $public as $post ) : setup_postdata( $post ); // template scope is global scope
				get_template_part( 'template-parts/card-project' );
			endforeach; wp_reset_postdata(); ?>
		</div>

		<?php if ( $national ) : ?>
			<section class="national" id="projects-national" hidden>
				<h2 class="national__title"><?php echo log_title( 'פריסה ארצית' ); ?></h2>
				<p class="national__lede">בלי מיקום אחד על המפה.</p>
				<ul class="national__list">
					<?php foreach ( $national as $p ) : ?>
						<li <?php echo log_project_data( $p->ID ); // phpcs:ignore WordPress.Security.EscapeOutput -- escaped in log_project_data() ?>>
							<?php if ( log_project_has_page( $p->ID ) ) : ?><a href="<?php echo esc_url( get_permalink( $p ) ); ?>"><?php echo esc_html( get_the_title( $p ) ); ?></a><?php else : echo esc_html( get_the_title( $p ) ); endif; ?>
							<span class="meta"><?php echo esc_html( implode( ' · ', array_filter( [ ( $c = log_project_client( $p->ID ) ) ? get_the_title( $c ) : '', log_project_stage( $p->ID )['label'] ] ) ) ); ?></span>
						</li>
					<?php endforeach; ?>
				</ul>
			</section>
		<?php endif; ?>

		<p class="projects-more"><button type="button" class="btn" id="projects-more" hidden>טעינת עוד</button></p>

		<p class="placeholder" id="projects-empty" hidden>לא נמצאו פרויקטים. <button type="button" class="finder__reset">ניקוי הסינון</button></p>
	<?php else : ?>
		<p class="placeholder">עדיין אין פרויקטים מאושרים לפרסום.</p>
	<?php endif; ?>
</div>
</div>
<?php get_footer();
