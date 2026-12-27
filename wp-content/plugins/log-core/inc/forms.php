<?php
/**
 * Forms (spec §13–14): contact and job application.
 *
 * Every submission is stored as a private `log_lead` post first, then emailed. If mail fails the
 * lead is still in the admin. Spam defence: honeypot + minimum fill time + per-IP rate limit.
 * Source tracking (UTM, referrer, landing page) is stored only when the visitor consented.
 *
 *   POST /wp-json/log/v1/contact   (JSON)
 *   POST /wp-json/log/v1/apply     (multipart, with a CV file)
 */

defined( 'ABSPATH' ) || exit;

const LOG_FORM_MIN_SECONDS = 4;
const LOG_FORM_MAX_PER_HOUR = 6;
const LOG_CV_MAX_BYTES = 5 * MB_IN_BYTES;

function log_contact_topics(): array {
	return [
		'business' => 'פיתוח עסקי ושיתופי פעולה',
		'control'  => 'חברת הבקרה',
		'jobs'     => 'גיוס',
		'finance'  => 'הנהלת חשבונות',
		'press'    => 'תקשורת',
		'other'    => 'אחר',
	];
}

/**
 * Who gets a contact message: the people in the table "מי מקבל את הפניות" (הגדרות לוג → פרטי קשר → מיילים).
 * A person with no topic ticked gets everything. A topic nobody took goes to everyone in the table, so a message is
 * never lost, and an empty table sends to the general address.
 *
 * @return string[]
 */
function log_contact_recipients( string $topic ): array {
	$all  = [];
	$mine = [];
	$rows = log_option( 'form_recipients', [] );
	foreach ( is_array( $rows ) ? $rows : [] as $row ) {
		$email = sanitize_email( (string) ( $row['email'] ?? '' ) );
		if ( ! is_email( $email ) ) {
			continue;
		}
		$all[]  = $email;
		$topics = array_filter( (array) ( $row['topics'] ?? [] ) );
		if ( ! $topics || in_array( $topic, $topics, true ) ) {
			$mine[] = $email;
		}
	}
	return array_values( array_unique( $mine ?: $all ?: [ log_option( 'email' ) ?: get_option( 'admin_email' ) ] ) );
}

add_action( 'init', function () {
	register_post_type( 'log_lead', [
		'labels' => [
			'name'          => 'פניות',
			'singular_name' => 'פנייה',
			'all_items'     => 'כל הפניות',
			'edit_item'     => 'פנייה',
			'not_found'     => 'אין פניות',
		],
		'public'              => false,
		'show_ui'             => true,
		'show_in_menu'        => true,
		'menu_position'       => 25,
		'menu_icon'           => 'dashicons-email-alt',
		'capability_type'     => 'post',
		'capabilities'        => [ 'create_posts' => 'do_not_allow' ],
		'map_meta_cap'        => true,
		'supports'            => [ 'title' ],
		'exclude_from_search' => true,
	] );
} );

add_action( 'rest_api_init', function () {
	register_rest_route( 'log/v1', '/contact', [
		'methods'             => 'POST',
		'callback'            => 'log_rest_contact',
		'permission_callback' => '__return_true',
	] );
	register_rest_route( 'log/v1', '/apply', [
		'methods'             => 'POST',
		'callback'            => 'log_rest_apply',
		'permission_callback' => '__return_true',
	] );
} );

/**
 * Shared guards. Returns a WP_Error or null.
 */
function log_form_guard( WP_REST_Request $r ): ?WP_Error {
	if ( ! empty( $r['website'] ) ) { // honeypot
		return new WP_Error( 'spam', 'משהו השתבש.', [ 'status' => 400 ] );
	}
	$started = (int) $r['started'];
	if ( ! $started || time() - $started < LOG_FORM_MIN_SECONDS ) {
		return new WP_Error( 'too_fast', 'נראה שהטופס נשלח מהר מדי. נסו שוב.', [ 'status' => 400 ] );
	}
	if ( empty( $r['consent'] ) ) {
		return new WP_Error( 'consent', 'צריך לאשר את מדיניות הפרטיות כדי לשלוח.', [ 'status' => 400 ] );
	}
	$key   = 'log_form_' . md5( $_SERVER['REMOTE_ADDR'] ?? '' );
	$count = (int) get_transient( $key );
	if ( $count >= LOG_FORM_MAX_PER_HOUR ) {
		return new WP_Error( 'rate', 'נשלחו יותר מדי פניות מהכתובת הזו. נסו שוב בעוד שעה.', [ 'status' => 429 ] );
	}
	set_transient( $key, $count + 1, HOUR_IN_SECONDS );
	return null;
}

function log_form_field_errors( array $values, array $rules ): array {
	$errors = [];
	foreach ( $rules as $field => [ $label, $required, $type ] ) {
		$v = trim( (string) ( $values[ $field ] ?? '' ) );
		if ( $required && $v === '' ) {
			$errors[ $field ] = "חסר: $label";
			continue;
		}
		if ( $v === '' ) {
			continue;
		}
		if ( $type === 'email' && ! is_email( $v ) ) {
			$errors[ $field ] = 'כתובת המייל לא נראית תקינה';
		}
		if ( $type === 'phone' && ! preg_match( '/^[\d\s\-+()]{7,20}$/', $v ) ) {
			$errors[ $field ] = 'מספר הטלפון לא נראה תקין';
		}
		if ( $type === 'url' && ! filter_var( $v, FILTER_VALIDATE_URL ) ) {
			$errors[ $field ] = 'הקישור לא נראה תקין';
		}
	}
	return $errors;
}

function log_form_source( WP_REST_Request $r ): array {
	if ( empty( $r['consent'] ) ) {
		return [];
	}
	$src = [];
	foreach ( [ 'page', 'utm_source', 'utm_medium', 'utm_campaign', 'referrer', 'landing' ] as $k ) {
		if ( ! empty( $r[ $k ] ) ) {
			$src[ $k ] = sanitize_text_field( substr( (string) $r[ $k ], 0, 300 ) );
		}
	}
	return $src;
}

function log_store_lead( string $type, string $title, array $data, array $source, ?int $attachment = null ): int {
	$id = wp_insert_post( [
		'post_type'   => 'log_lead',
		'post_status' => 'private',
		'post_title'  => $title,
	] );
	if ( ! $id || is_wp_error( $id ) ) {
		return 0;
	}
	update_post_meta( $id, '_lead_type', $type );
	update_post_meta( $id, '_lead_data', $data );
	update_post_meta( $id, '_lead_source', $source );
	update_post_meta( $id, '_lead_ip', sanitize_text_field( $_SERVER['REMOTE_ADDR'] ?? '' ) );
	if ( $attachment ) {
		update_post_meta( $id, '_lead_attachment', $attachment );
		wp_update_post( [ 'ID' => $attachment, 'post_parent' => $id ] );
	}
	return $id;
}

/**
 * Mails a lead and writes on it who it was sent to and whether the server took it, so a mail that never left shows in
 * the list of leads and not only in a missing answer.
 *
 * @param string|string[] $to
 */
function log_send_lead_mail( int $lead, $to, string $subject, array $rows, ?string $attachment_path = null ): bool {
	$lines = [];
	foreach ( $rows as $label => $value ) {
		if ( $value === '' || $value === null ) {
			continue;
		}
		$lines[] = "$label: $value";
	}
	$body    = implode( "\n", $lines ) . "\n\n— נשלח מהאתר log-pm.co.il";
	$headers = [ 'Content-Type: text/plain; charset=UTF-8' ];
	if ( ! empty( $rows['מייל'] ) && is_email( $rows['מייל'] ) ) {
		$headers[] = 'Reply-To: ' . $rows['מייל'];
	}
	$error  = '';
	$listen = static function ( WP_Error $e ) use ( &$error ) { $error = $e->get_error_message(); };
	add_action( 'wp_mail_failed', $listen );
	$sent = wp_mail( $to, $subject, $body, $headers, $attachment_path ? [ $attachment_path ] : [] );
	remove_action( 'wp_mail_failed', $listen );
	if ( $lead ) {
		update_post_meta( $lead, '_lead_mail', [ 'to' => implode( ', ', (array) $to ), 'sent' => $sent, 'error' => $error ] );
	}
	return $sent;
}

function log_rest_contact( WP_REST_Request $r ) {
	if ( $err = log_form_guard( $r ) ) {
		return $err;
	}
	$topics = log_contact_topics();
	$errors = log_form_field_errors( $r->get_params(), [
		'name'    => [ 'שם', true, 'text' ],
		'email'   => [ 'מייל', true, 'email' ],
		'phone'   => [ 'טלפון', true, 'phone' ],
		'message' => [ 'הודעה', false, 'text' ],
	] );
	$topic = sanitize_key( $r['topic'] ?? 'other' );
	if ( ! isset( $topics[ $topic ] ) ) {
		$errors['topic'] = 'בחרו נושא';
	}
	if ( $errors ) {
		return new WP_Error( 'validation', 'יש כמה שדות לתקן.', [ 'status' => 422, 'fields' => $errors ] );
	}

	$data = [
		'name'    => sanitize_text_field( $r['name'] ),
		'org'     => sanitize_text_field( $r['org'] ?? '' ),
		'phone'   => sanitize_text_field( $r['phone'] ?? '' ),
		'email'   => sanitize_email( $r['email'] ),
		'topic'   => $topic,
		'message' => sanitize_textarea_field( $r['message'] ?? '' ),
		'project' => log_project_from_param( $r['project'] ?? '' ),
	];
	$source = log_form_source( $r );
	$lead   = log_store_lead( 'contact', $data['name'] . ' · ' . $topics[ $topic ], $data, $source );

	$to   = log_contact_recipients( $topic );
	$rows = [
		'נושא'    => $topics[ $topic ],
		'שם'      => $data['name'],
		'ארגון'   => $data['org'],
		'טלפון'   => $data['phone'],
		'מייל'    => $data['email'],
		'הודעה'   => $data['message'],
		'פרויקט'  => $data['project'] ? get_the_title( $data['project'] ) . ' (' . log_project_link( $data['project'] ) . ')' : '',
		'מקור'    => $source ? wp_json_encode( $source, JSON_UNESCAPED_UNICODE ) : '',
		'נשלח'    => wp_date( 'd/m/Y H:i' ),
	];
	log_send_lead_mail( $lead, $to, 'פנייה מהאתר: ' . $topics[ $topic ] . ' · ' . $data['name'], $rows );

	return rest_ensure_response( [ 'ok' => true, 'lead' => $lead, 'message' => 'תודה, קיבלנו. נחזור אליכם בהקדם.' ] );
}

function log_rest_apply( WP_REST_Request $r ) {
	if ( $err = log_form_guard( $r ) ) {
		return $err;
	}
	$errors = log_form_field_errors( $r->get_params(), [
		'name'     => [ 'שם', true, 'text' ],
		'phone'    => [ 'טלפון', true, 'phone' ],
		'email'    => [ 'מייל', true, 'email' ],
		'linkedin' => [ 'LinkedIn', false, 'url' ],
	] );

	// Applications come only from an open job's page (spec v6 §14).
	$job = (int) ( $r['job'] ?? 0 );
	if ( ! $job || get_post_type( $job ) !== 'log_job' || get_post_status( $job ) !== 'publish' || ! log_field( 'is_open', $job ) ) {
		return new WP_Error( 'job_closed', 'המשרה הזו כבר לא פתוחה להגשה.', [ 'status' => 410 ] );
	}

	$files = $r->get_file_params();
	$cv    = $files['cv'] ?? null;
	if ( ! $cv || empty( $cv['tmp_name'] ) || $cv['error'] !== UPLOAD_ERR_OK ) {
		$errors['cv'] = 'צרפו קורות חיים (PDF או Word, עד 5MB)';
	} elseif ( $cv['size'] > LOG_CV_MAX_BYTES ) {
		$errors['cv'] = 'הקובץ גדול מ-5MB';
	} else {
		$check = wp_check_filetype_and_ext( $cv['tmp_name'], $cv['name'], [
			'pdf'  => 'application/pdf',
			'doc'  => 'application/msword',
			'docx' => 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
		] );
		if ( empty( $check['ext'] ) ) {
			$errors['cv'] = 'רק PDF או Word';
		}
	}
	if ( $errors ) {
		return new WP_Error( 'validation', 'יש כמה שדות לתקן.', [ 'status' => 422, 'fields' => $errors ] );
	}

	// A private attachment under a random name, in the folder no address opens (cv.php).
	require_once ABSPATH . 'wp-admin/includes/file.php';
	require_once ABSPATH . 'wp-admin/includes/media.php';
	require_once ABSPATH . 'wp-admin/includes/image.php';
	add_filter( 'upload_dir', 'log_cv_upload_dir' );
	add_filter( 'fallback_intermediate_image_sizes', '__return_empty_array' ); // no picture of a PDF's first page
	$_FILES['cv']['name'] = wp_generate_password( 12, false ) . '.' . $check['ext'];
	$attachment = media_handle_upload( 'cv', 0, [ 'post_status' => 'private' ], [ 'test_form' => false ] );
	remove_filter( 'upload_dir', 'log_cv_upload_dir' );
	remove_filter( 'fallback_intermediate_image_sizes', '__return_empty_array' );
	if ( is_wp_error( $attachment ) ) {
		return new WP_Error( 'upload', 'לא הצלחנו לשמור את הקובץ. נסו שוב.', [ 'status' => 500 ] );
	}

	$data = [
		'name'       => sanitize_text_field( $r['name'] ),
		'phone'      => sanitize_text_field( $r['phone'] ),
		'email'      => sanitize_email( $r['email'] ),
		'linkedin'   => esc_url_raw( $r['linkedin'] ?? '' ),
		'heard'      => sanitize_text_field( $r['heard'] ?? '' ),
		'job'        => $job,
		'keep'       => ! empty( $r['keep'] ),
	];
	$source = log_form_source( $r );
	$title  = $data['name'] . ' · ' . get_the_title( $job );
	$lead   = log_store_lead( 'apply', $title, $data, $source, (int) $attachment );

	$to   = log_option( 'email_jobs' ) ?: log_option( 'email' ) ?: get_option( 'admin_email' );
	$rows = [
		'משרה'          => get_the_title( $job ) . ' (' . get_permalink( $job ) . ')',
		'מספר משרה'     => (string) log_field( 'job_number', $job, '' ),
		'שם'            => $data['name'],
		'טלפון'         => $data['phone'],
		'מייל'          => $data['email'],
		'LinkedIn'      => $data['linkedin'],
		'איך שמעו עלינו' => $data['heard'],
		'שמירה למשרות עתידיות' => $data['keep'] ? 'כן' : 'לא',
		'מקור'          => $source ? wp_json_encode( $source, JSON_UNESCAPED_UNICODE ) : '',
		'נשלח'          => wp_date( 'd/m/Y H:i' ),
	];
	log_send_lead_mail( $lead, $to, 'מועמדות: ' . $title, $rows, get_attached_file( $attachment ) );

	// Confirmation to the candidate.
	wp_mail(
		$data['email'],
		'קיבלנו את המועמדות שלך: ' . html_entity_decode( get_the_title( $job ), ENT_QUOTES, 'UTF-8' ),
		sprintf(
			"שלום %s,\n\nתודה שהגשת מועמדות למשרת %s בלוג ניהול פרויקטים. קורות החיים אצלנו, ואם יש התאמה נחזור אלייך.\n\nלוג ניהול פרויקטים",
			$data['name'],
			html_entity_decode( get_the_title( $job ), ENT_QUOTES, 'UTF-8' )
		)
	);

	return rest_ensure_response( [ 'ok' => true, 'lead' => $lead, 'message' => 'תודה! קורות החיים אצלנו, ושלחנו לך אישור במייל. אם יש התאמה, נחזור אלייך.' ] );
}

/**
 * Admin view of a lead: read-only details, with a download link for the CV.
 */
add_action( 'add_meta_boxes_log_lead', function () {
	add_meta_box( 'log_lead_details', 'פרטי הפנייה', function ( WP_Post $post ) {
		$data   = (array) get_post_meta( $post->ID, '_lead_data', true );
		$source = (array) get_post_meta( $post->ID, '_lead_source', true );
		$labels = [
			'name' => 'שם', 'org' => 'ארגון', 'phone' => 'טלפון', 'email' => 'מייל', 'topic' => 'נושא',
			'message' => 'הודעה', 'project' => 'פרויקט', 'linkedin' => 'LinkedIn', 'heard' => 'איך שמעו',
			'job' => 'משרה', 'keep' => 'שמירה למשרות עתידיות',
		];
		echo '<table class="widefat striped"><tbody>';
		foreach ( $data as $k => $v ) {
			if ( $k === 'topic' ) {
				$v = log_contact_topics()[ $v ] ?? $v;
			} elseif ( in_array( $k, [ 'project', 'job' ], true ) ) {
				$v = $v ? get_the_title( (int) $v ) : '—';
			} elseif ( $k === 'keep' ) {
				$v = $v ? 'כן' : 'לא';
			}
			printf( '<tr><th style="width:180px">%s</th><td>%s</td></tr>', esc_html( $labels[ $k ] ?? $k ), nl2br( esc_html( (string) $v ) ) );
		}
		if ( $att = get_post_meta( $post->ID, '_lead_attachment', true ) ) {
			printf( '<tr><th>קורות חיים</th><td><a href="%s">הורדה</a></td></tr>', esc_url( log_cv_url( (int) $att ) ) );
		}
		if ( $source ) {
			printf( '<tr><th>מקור הגעה</th><td><code>%s</code></td></tr>', esc_html( wp_json_encode( $source, JSON_UNESCAPED_UNICODE ) ) );
		}
		if ( $mail = log_lead_mail_status( $post->ID ) ) {
			printf( '<tr><th>נשלח במייל</th><td>%s</td></tr>', esc_html( $mail ) );
		}
		printf( '<tr><th>תאריך</th><td>%s</td></tr>', esc_html( get_the_date( 'd/m/Y H:i', $post ) ) );
		echo '</tbody></table>';
	}, 'log_lead', 'normal', 'high' );
} );

/** In words: who the lead was mailed to, or why it wasn't. Empty for a lead older than this record. */
function log_lead_mail_status( int $id ): string {
	$mail = get_post_meta( $id, '_lead_mail', true );
	if ( ! is_array( $mail ) ) {
		return '';
	}
	return $mail['sent'] ? 'אל ' . $mail['to'] : 'לא נשלח אל ' . $mail['to'] . ( $mail['error'] ? ' (' . $mail['error'] . ')' : '' );
}

add_filter( 'manage_log_lead_posts_columns', function ( array $cols ): array {
	return [ 'cb' => $cols['cb'], 'title' => 'פנייה', 'lead_type' => 'סוג', 'lead_email' => 'מייל', 'lead_mail' => 'נשלח במייל', 'date' => 'תאריך' ];
} );
add_action( 'manage_log_lead_posts_custom_column', function ( string $col, int $id ) {
	$data = (array) get_post_meta( $id, '_lead_data', true );
	if ( $col === 'lead_type' ) {
		echo get_post_meta( $id, '_lead_type', true ) === 'apply' ? 'מועמדות' : 'צור קשר';
	} elseif ( $col === 'lead_email' ) {
		echo esc_html( $data['email'] ?? '' );
	} elseif ( $col === 'lead_mail' ) {
		echo esc_html( log_lead_mail_status( $id ) ?: '—' );
	}
}, 10, 2 );
