<?php
/**
 * Contact (spec v6 §15): a title only, one form, and beside it the two offices with LinkedIn and Instagram.
 * The form's topic decides who gets the message (log_contact_recipients()).
 * Topic and project arrive prefilled from the address (?topic=control, ?project={slug}) and stay editable.
 * After sending, a success message replaces the form, with a way back home or to the project.
 */
get_header();
the_post();
$topics  = log_contact_topics();
$topic   = sanitize_key( $_GET['topic'] ?? '' );
$topic   = isset( $topics[ $topic ] ) ? $topic : '';
$project = log_project_from_param( wp_unslash( $_GET['project'] ?? '' ) );
$privacy = get_privacy_policy_url();
?>
<?php
get_template_part( 'template-parts/opener', null, [
	'class' => 'opener--compact',
	'title' => log_title( log_text( 'hero_title', 'דברו איתנו' ), true ),
] );
?>

<div class="container contact">
	<div class="contact__form">
		<form class="form form--contact" data-endpoint="contact" novalidate>
			<?php get_template_part( 'template-parts/form-fields' ); ?>
			<input type="hidden" name="project" value="<?php echo $project ? esc_attr( rawurldecode( get_post_field( 'post_name', $project ) ) ) : ''; ?>">
			<?php if ( $project ) : ?>
				<p class="form__context">בנוגע לפרויקט <strong><?php echo esc_html( get_the_title( $project ) ); ?></strong> <button type="button" class="form__context-clear">הסרה</button></p>
			<?php endif; ?>
			<div class="form__grid">
				<label class="field"><span>שם</span><input type="text" name="name" required autocomplete="name"></label>
				<label class="field"><span>ארגון <small>(לא חובה)</small></span><input type="text" name="org" autocomplete="organization"></label>
				<label class="field"><span>טלפון</span><input type="tel" name="phone" required autocomplete="tel" inputmode="tel"></label>
				<label class="field"><span>מייל</span><input type="email" name="email" required autocomplete="email"></label>
				<div class="field field--wide" role="radiogroup" aria-labelledby="contact-topic" aria-required="true">
					<span id="contact-topic">נושא</span>
					<div class="choices">
						<?php foreach ( $topics as $key => $label ) : ?>
							<label class="choice"><input type="radio" name="topic" value="<?php echo esc_attr( $key ); ?>" required<?php checked( $topic ?: ( $project ? 'business' : '' ), $key ); ?>><span><?php echo esc_html( $label ); ?></span></label>
						<?php endforeach; ?>
					</div>
				</div>
				<label class="field field--wide"><span>הודעה <small>(לא חובה)</small></span><textarea name="message" rows="3"></textarea></label>
			</div>
			<div class="form__foot">
				<label class="check"><input type="checkbox" name="consent" value="1" required><span>קראתי את <a href="<?php echo esc_url( $privacy ); ?>" target="_blank" rel="noopener">מדיניות הפרטיות</a> ומאשר.ת שתחזרו אליי.</span></label>
				<button class="btn btn--primary" type="submit"><span>שליחה</span><i class="arrow" aria-hidden="true"></i></button>
			</div>
			<p class="form__error" role="alert" hidden></p>
			<p class="form__success" hidden></p>
			<p class="form__after" hidden>
				<?php if ( $project && log_project_has_page( $project ) ) : ?>
					<a class="link-more" href="<?php echo esc_url( get_permalink( $project ) ); ?>">חזרה לפרויקט <?php echo esc_html( get_the_title( $project ) ); ?></a>
				<?php else : ?>
					<a class="link-more" href="<?php echo esc_url( home_url( '/' ) ); ?>">חזרה לעמוד הבית</a>
				<?php endif; ?>
			</p>
		</form>
	</div>

	<aside class="contact__side">
		<?php foreach ( log_offices() as $office ) { get_template_part( 'template-parts/office', null, $office ); } ?>
		<?php get_template_part( 'template-parts/social' ); ?>
	</aside>
</div>
<?php get_footer();
