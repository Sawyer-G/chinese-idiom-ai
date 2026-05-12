from rest_framework import serializers

class SubscriptionSerializer(serializers.Serializer):
    id = serializers.CharField()
    currentPlan = serializers.ChoiceField(choices=['free', 'one_time', 'recurring'])
    autoRenew = serializers.BooleanField()
    status = serializers.ChoiceField(choices=['active', 'expired', 'cancelled'])

class BillingCycleSerializer(serializers.Serializer):
    startDate = serializers.CharField(allow_null=True)
    endDate = serializers.CharField(allow_null=True)
    nextBillingDate = serializers.CharField(allow_null=True)
    remainingDays = serializers.IntegerField()
    totalDays = serializers.IntegerField()
    percentRemaining = serializers.IntegerField()

class SubscriptionHistorySerializer(serializers.Serializer):
    id = serializers.CharField()
    type = serializers.CharField()
    startDate = serializers.CharField()
    endDate = serializers.CharField()
    status = serializers.CharField()
    amount = serializers.CharField()
    quantity = serializers.IntegerField(default=1)
    period = serializers.CharField(required=False) 