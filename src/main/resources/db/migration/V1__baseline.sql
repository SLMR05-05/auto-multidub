
create table audios (
    created_at timestamp(6),
    id bigint AUTO_INCREMENT,
    translation_id bigint not null,
    language_code varchar(10) not null,
    format varchar(20) not null,
    file_path varchar(600) not null,
    file_name varchar(255) not null,
    primary key (id)
);

create table audit_logs (
    actor_id bigint,
    created_at timestamp(6) not null,
    id bigint AUTO_INCREMENT,
    action varchar(60) not null,
    entity_type varchar(60) not null,
    entity_id varchar(80),
    actor_email varchar(150),
    after_data LONGTEXT,
    before_data LONGTEXT,
    primary key (id)
);

create table bus_stops (
    latitude float(53) not null,
    longitude float(53) not null,
    created_at timestamp(6) not null,
    id bigint AUTO_INCREMENT,
    ward_id bigint,
    code varchar(40) not null unique,
    name varchar(200) not null,
    note varchar(300),
    primary key (id)
);

create table conversation_messages (
    created_at timestamp(6) not null,
    id bigint AUTO_INCREMENT,
    session_id bigint not null,
    input_type varchar(20) not null,
    sender_type varchar(20) not null,
    audio_url varchar(500),
    content TEXT not null,
    primary key (id)
);

create table conversation_sessions (
    current_poi_id bigint,
    ended_at timestamp(6),
    id bigint AUTO_INCREMENT,
    started_at timestamp(6) not null,
    language_code varchar(10) not null,
    device_id varchar(100) not null,
    session_title varchar(200),
    primary key (id)
);

create table devices (
    analytics_consent boolean not null,
    consent_updated_at timestamp(6),
    created_at timestamp(6) not null,
    last_seen_at timestamp(6) not null,
    user_id bigint,
    preferred_language varchar(10),
    app_version varchar(20),
    device_type varchar(30),
    os_version varchar(50),
    device_id varchar(64) not null,
    primary key (device_id)
);

create table guides (
    created_at timestamp(6),
    id bigint AUTO_INCREMENT,
    location_id bigint not null,
    source_language varchar(10) not null,
    title varchar(200) not null,
    content LONGTEXT not null,
    primary key (id)
);

create table histories (
    created_at timestamp(6),
    id bigint AUTO_INCREMENT,
    reference_id bigint,
    user_id bigint not null,
    action varchar(30) not null,
    detail varchar(500),
    primary key (id)
);

create table languages (
    active boolean not null,
    is_default boolean not null,
    order_index integer not null,
    created_at timestamp(6) not null,
    id bigint AUTO_INCREMENT,
    code varchar(10) not null unique,
    locale_tts varchar(20) not null,
    name varchar(50) not null,
    native_name varchar(100) not null,
    primary key (id)
);

create table location_points (
    accuracy_meters float(53) not null,
    latitude float(53) not null,
    longitude float(53) not null,
    created_at timestamp(6) not null,
    id bigint AUTO_INCREMENT,
    recorded_at timestamp(6) not null,
    device_id varchar(64) not null,
    session_id varchar(64) not null,
    primary key (id)
);

create table locations (
    created_at timestamp(6),
    id bigint AUTO_INCREMENT,
    city varchar(100),
    country varchar(100),
    name varchar(150) not null,
    description TEXT,
    primary key (id)
);

create table offline_packages (
    poi_count integer not null,
    built_at timestamp(6),
    created_at timestamp(6) not null,
    data_version bigint not null,
    id bigint AUTO_INCREMENT,
    size_bytes bigint not null,
    tour_id bigint,
    ward_id bigint,
    language_code varchar(10) not null,
    checksum_sha256 varchar(64),
    code varchar(80) not null unique,
    name varchar(250) not null,
    error_message varchar(500),
    file_path varchar(700),
    status enum ('BUILDING','FAILED','READY') not null,
    primary key (id)
);

create table password_reset_tokens (
    created_at timestamp(6) not null,
    expires_at timestamp(6) not null,
    id bigint AUTO_INCREMENT,
    used_at timestamp(6),
    user_id bigint not null,
    token_hash varchar(64) not null unique,
    primary key (id)
);

create table playback_logs (
    is_completed boolean not null,
    listened_seconds integer not null,
    valid_listen boolean not null,
    bus_stop_id bigint,
    created_at timestamp(6) not null,
    end_time timestamp(6),
    poi_id bigint not null,
    qr_id bigint,
    start_time timestamp(6) not null,
    user_id bigint,
    language_code varchar(10) not null,
    qr_code varchar(32),
    device_id varchar(64) not null,
    id varchar(64) not null,
    audio_mode enum ('LOCAL_AUDIO','PRERECORDED','STREAM_AUDIO','TEXT','TTS') not null,
    trigger_type enum ('GPS','MANUAL','QR') not null,
    primary key (id)
);

create table poi_audios (
    duration_seconds float(53) not null,
    created_at timestamp(6) not null,
    id bigint AUTO_INCREMENT,
    poi_id bigint not null,
    size_bytes bigint not null,
    language_code varchar(10) not null,
    format varchar(20) not null,
    checksum_sha256 varchar(64),
    content_type varchar(120) not null,
    file_path varchar(700) not null,
    file_name varchar(255) not null,
    primary key (id),
    constraint uk_poi_audio_lang unique (poi_id, language_code)
);

create table poi_images (
    cover_image boolean not null,
    sort_order integer not null,
    created_at timestamp(6) not null,
    id bigint AUTO_INCREMENT,
    poi_id bigint not null,
    size_bytes bigint not null,
    content_type varchar(120) not null,
    image_url varchar(600),
    file_path varchar(700) not null,
    file_name varchar(255) not null,
    primary key (id)
);

create table poi_translations (
    id bigint AUTO_INCREMENT,
    poi_id bigint not null,
    updated_at timestamp(6) not null,
    language_code varchar(10) not null,
    name varchar(250) not null,
    description LONGTEXT,
    tts_script LONGTEXT,
    primary key (id),
    constraint uk_poi_translation_lang unique (poi_id, language_code)
);

create table pois (
    cooldown_minutes integer,
    latitude float(53) not null,
    longitude float(53) not null,
    previously_published boolean not null,
    priority integer not null,
    radius_meters integer not null,
    bus_stop_id bigint,
    created_at timestamp(6) not null,
    id bigint AUTO_INCREMENT,
    updated_at timestamp(6) not null,
    version bigint not null,
    ward_id bigint,
    code varchar(120) not null unique,
    name varchar(250) not null,
    status enum ('ARCHIVED','DRAFT','PUBLISHED','READY') not null,
    primary key (id)
);

create table qr_codes (
    active boolean not null,
    bus_stop_id bigint,
    created_at timestamp(6) not null,
    id bigint AUTO_INCREMENT,
    poi_id bigint,
    updated_at timestamp(6) not null,
    version bigint not null,
    label varchar(30) not null,
    code varchar(32) not null unique,
    created_by varchar(150),
    primary key (id)
);

create table refresh_tokens (
    created_at timestamp(6) not null,
    expires_at timestamp(6) not null,
    id bigint AUTO_INCREMENT,
    revoked_at timestamp(6),
    user_id bigint not null,
    family_id varchar(36) not null,
    device_id varchar(64),
    token_hash varchar(64) not null unique,
    user_agent varchar(255),
    primary key (id)
);

create table system_settings (
    updated_at timestamp(6) not null,
    setting_key varchar(80) not null,
    description varchar(300),
    setting_value varchar(500) not null,
    primary key (setting_key)
);

create table tour_pois (
    order_index integer not null,
    id bigint AUTO_INCREMENT,
    poi_id bigint not null,
    tour_id bigint not null,
    primary key (id),
    constraint uk_tour_poi unique (tour_id, poi_id)
);

create table tours (
    created_at timestamp(6) not null,
    id bigint AUTO_INCREMENT,
    updated_at timestamp(6) not null,
    version bigint not null,
    code varchar(120) not null unique,
    name varchar(250) not null,
    description TEXT,
    status enum ('ARCHIVED','DRAFT','PUBLISHED') not null,
    primary key (id)
);

create table tracking_sessions (
    created_at timestamp(6) not null,
    ended_at timestamp(6),
    started_at timestamp(6) not null,
    device_id varchar(64) not null,
    id varchar(64) not null,
    primary key (id)
);

create table translations (
    created_at timestamp(6),
    guide_id bigint,
    id bigint AUTO_INCREMENT,
    user_id bigint,
    source_language varchar(10) not null,
    target_language varchar(10) not null,
    provider varchar(40) not null,
    original_text LONGTEXT not null,
    translated_text LONGTEXT not null,
    primary key (id)
);

create table user_favorites (
    created_at timestamp(6) not null,
    id bigint AUTO_INCREMENT,
    poi_id bigint not null,
    user_id bigint not null,
    primary key (id),
    constraint uk_user_favorite unique (user_id, poi_id)
);

create table users (
    email_verified boolean not null,
    failed_attempts integer not null,
    is_active boolean not null,
    created_at timestamp(6) not null,
    deleted_at timestamp(6),
    id bigint AUTO_INCREMENT,
    last_login_at timestamp(6),
    locked_until timestamp(6),
    phone varchar(30),
    full_name varchar(100) not null,
    email varchar(150) not null unique,
    avatar_url varchar(500),
    password varchar(255) not null,
    role enum ('ADMIN','ANALYST','EDITOR','USER') not null,
    primary key (id)
);

create table wards (
    created_at timestamp(6) not null,
    id bigint AUTO_INCREMENT,
    code varchar(40) not null unique,
    district varchar(150),
    name varchar(150) not null,
    primary key (id)
);

create index idx_audit_created 
   on audit_logs (created_at);

create index idx_audit_entity 
   on audit_logs (entity_type, entity_id);

create index idx_audit_actor 
   on audit_logs (actor_email);

create index idx_msg_session 
   on conversation_messages (session_id);

create index idx_conv_device 
   on conversation_sessions (device_id);

create index idx_conv_poi 
   on conversation_sessions (current_poi_id);

create index idx_location_session 
   on location_points (session_id);

create index idx_location_device 
   on location_points (device_id);

create index idx_location_recorded 
   on location_points (recorded_at);

create index idx_package_lang 
   on offline_packages (language_code);

create index idx_package_status 
   on offline_packages (status);

create index idx_reset_user 
   on password_reset_tokens (user_id);

create index idx_playback_device 
   on playback_logs (device_id);

create index idx_playback_poi 
   on playback_logs (poi_id);

create index idx_playback_start 
   on playback_logs (start_time);

create index idx_playback_trigger 
   on playback_logs (trigger_type);

create index idx_playback_qr 
   on playback_logs (qr_id);

create index idx_poi_image_order 
   on poi_images (poi_id, sort_order);

create index idx_poi_status 
   on pois (status);

create index idx_poi_version 
   on pois (version);

create index idx_poi_ward 
   on pois (ward_id);

create index idx_qr_poi 
   on qr_codes (poi_id);

create index idx_qr_stop 
   on qr_codes (bus_stop_id);

create index idx_refresh_user 
   on refresh_tokens (user_id);

create index idx_refresh_family 
   on refresh_tokens (family_id);

create index idx_tour_poi_order 
   on tour_pois (tour_id, order_index);

create index idx_tracking_device 
   on tracking_sessions (device_id);

create index idx_tracking_started 
   on tracking_sessions (started_at);

create index idx_favorite_user 
   on user_favorites (user_id);

create index idx_favorite_poi 
   on user_favorites (poi_id);

alter table if exists bus_stops 
   add constraint FK455wjtu6u45imvonp4g7btvmn 
   foreign key (ward_id) 
   references wards;

alter table if exists conversation_messages 
   add constraint FKprp1k2b526h35rwj0t0wmvx88 
   foreign key (session_id) 
   references conversation_sessions;

alter table if exists conversation_sessions 
   add constraint FK96s7xil2j7jhvxotywoqpgmc0 
   foreign key (current_poi_id) 
   references pois;

alter table if exists poi_audios 
   add constraint FK4o9u5d7lmoyrn13otiwmax3sd 
   foreign key (poi_id) 
   references pois;

alter table if exists poi_images 
   add constraint FKsp7s4btbbwge8du0uw8phf2ol 
   foreign key (poi_id) 
   references pois;

alter table if exists poi_translations 
   add constraint FKcbu8d60rj4ll4t7gr2939r5tg 
   foreign key (poi_id) 
   references pois;

alter table if exists pois 
   add constraint FK45twkywjskdv85wu3vib8de74 
   foreign key (bus_stop_id) 
   references bus_stops;

alter table if exists pois 
   add constraint FKt3yyda4q2nc6hcd68vci1ysr5 
   foreign key (ward_id) 
   references wards;

alter table if exists qr_codes 
   add constraint FKhoubx0dd5g21ohj6wfja5cw3p 
   foreign key (bus_stop_id) 
   references bus_stops;

alter table if exists qr_codes 
   add constraint FK6sx7gcwsq8jrr6ppk9q9hsu44 
   foreign key (poi_id) 
   references pois;

alter table if exists tour_pois 
   add constraint FKqspoxr0kwf2ap2pomd57v98a5 
   foreign key (poi_id) 
   references pois;

alter table if exists tour_pois 
   add constraint FKrbijqkhht5kfrt5rtpakiaeb5 
   foreign key (tour_id) 
   references tours;
