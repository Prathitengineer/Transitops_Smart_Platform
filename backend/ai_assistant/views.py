from rest_framework import response, status, views

from accounts.permissions import IsAdminOrFleetManager
from .serializers import AIChatRequestSerializer
from .services import ask_transitops_ai, get_ollama_status


class AIStatusAPIView(views.APIView):
    """Return local Ollama connection and model status for Admin/Fleet Manager."""

    permission_classes = [IsAdminOrFleetManager]

    def get(self, request):
        return response.Response(get_ollama_status(), status=status.HTTP_200_OK)


class AIChatAPIView(views.APIView):
    """Chat endpoint grounded in live TransitOps DB data via local Ollama."""

    permission_classes = [IsAdminOrFleetManager]

    def post(self, request):
        serializer = AIChatRequestSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        result = ask_transitops_ai(
            user=request.user,
            message=serializer.validated_data["message"],
            history=serializer.validated_data.get("history", []),
        )
        return response.Response(result, status=status.HTTP_200_OK)
