#!/bin/sh
# Creates waste-movement-backend's events topic and the insights service's queue
# on it, named as on CDP (DWT ADR 6, with the underscores CDP requires) and
# with CDP's defaults: raw message delivery, a 60-second visibility timeout,
# 20-second long polling, 14 days' retention and a -deadletter queue (kept 10
# days) that takes a message after 3 failed receives.
#
# Floci keeps these on the floci-data volume, so the settings are applied on
# every start rather than only on creation: changing one here then reaches
# everyone's existing volume, instead of failing because the queue already
# exists with different settings.
set -e

ACCOUNT=000000000000
REGION=eu-west-2
TOPIC=waste_movement_backend_events
QUEUE=dwt_insights_service_movements
DLQ="$QUEUE-deadletter"

TOPIC_ARN=$(aws sns create-topic --name "$TOPIC" --query TopicArn --output text)
DLQ_URL=$(aws sqs create-queue --queue-name "$DLQ" --query QueueUrl --output text)
QUEUE_URL=$(aws sqs create-queue --queue-name "$QUEUE" --query QueueUrl --output text)

aws sqs set-queue-attributes --queue-url "$DLQ_URL" --attributes '{
  "VisibilityTimeout": "60",
  "ReceiveMessageWaitTimeSeconds": "20",
  "MessageRetentionPeriod": "864000"
}'
aws sqs set-queue-attributes --queue-url "$QUEUE_URL" --attributes "{
  \"VisibilityTimeout\": \"60\",
  \"ReceiveMessageWaitTimeSeconds\": \"20\",
  \"MessageRetentionPeriod\": \"1209600\",
  \"RedrivePolicy\": \"{\\\"deadLetterTargetArn\\\":\\\"arn:aws:sqs:$REGION:$ACCOUNT:$DLQ\\\",\\\"maxReceiveCount\\\":\\\"3\\\"}\"
}"

SUBSCRIPTION_ARN=$(aws sns subscribe \
  --topic-arn "$TOPIC_ARN" \
  --protocol sqs \
  --notification-endpoint "arn:aws:sqs:$REGION:$ACCOUNT:$QUEUE" \
  --query SubscriptionArn --output text)
aws sns set-subscription-attributes \
  --subscription-arn "$SUBSCRIPTION_ARN" \
  --attribute-name RawMessageDelivery \
  --attribute-value true

# Floci's health check waits for this
touch /tmp/movement-events-created
echo "Created $TOPIC and subscribed $QUEUE to it"
