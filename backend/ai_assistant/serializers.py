from rest_framework import serializers


class HistoryItemSerializer(serializers.Serializer):
    role = serializers.ChoiceField(choices=["user", "assistant"])
    content = serializers.CharField(max_length=2000)


class AIChatRequestSerializer(serializers.Serializer):
    message = serializers.CharField(max_length=1500)
    history = HistoryItemSerializer(many=True, required=False, default=list)
