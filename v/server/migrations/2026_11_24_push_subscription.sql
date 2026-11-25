--
-- The devices that asked to be alerted, through Web Push, when an
-- application's data changes, e.g., a tracker user's laptop browser.
-- Why a new table: the existing subscription table holds business
-- subscriptions, not push ones.
-- Why the unique key is named id: mutall marks a table's identifier that way,
-- and a device subscribes once per application; subscribing again updates it.
create table if not exists push_subscription(
    push_subscription int not null auto_increment,
    user int not null comment '{"title":"The signed-in user who subscribed"}',
    application int not null comment '{"title":"The application whose changes are pushed"}',
    endpoint varchar(512) not null comment '{"title":"The push service address of the device"}',
    p256dh varchar(255) not null comment '{"title":"The device public key"}',
    auth varchar(64) not null comment '{"title":"The device authentication secret"}',
    created datetime not null default current_timestamp comment '{"title":"When the device subscribed"}',
    primary key (push_subscription),
    unique key id (application, endpoint),
    key push_subscription_user (user),
    constraint push_subscription_user foreign key (user) references user (user) on delete cascade,
    constraint push_subscription_application foreign key (application) references application (application) on delete cascade
) engine=InnoDB default charset=utf8mb4 collate=utf8mb4_general_ci
comment='{"title":"Web push subscription of a device"}';
