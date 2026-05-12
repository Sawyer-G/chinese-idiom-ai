from rest_framework import viewsets, status, permissions
from rest_framework.response import Response
from rest_framework.decorators import action
from .models import SupportTicket, FAQ
from .serializers import SupportTicketSerializer, FAQSerializer
from django.core.mail import send_mail
from django.conf import settings
import logging
import datetime
import ssl
from django.core.mail.backends.smtp import EmailBackend
from django.core.mail import EmailMessage

logger = logging.getLogger(__name__)

class SupportViewSet(viewsets.ModelViewSet):
    serializer_class = SupportTicketSerializer
    
    def get_permissions(self):
        if self.action == 'create':
            return [permissions.AllowAny()]
        return [permissions.IsAdminUser()]
    
    def get_queryset(self):
        if self.request.user.is_staff:
            return SupportTicket.objects.all()
        return SupportTicket.objects.none()
    
    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        
        # 如果用户已登录，关联用户
        user = None
        if request.user.is_authenticated:
            user = request.user
            # 确保使用用户的邮箱
            serializer.validated_data['email'] = request.user.email
        
        try:
            # 创建支持工单
            ticket = SupportTicket(
                subject=serializer.validated_data['subject'],
                message=serializer.validated_data['message'],
                email=serializer.validated_data['email'],
                user=user,
                created_at=datetime.datetime.now()
            ).save()
            
            # 发送邮件通知
            self._send_notification_email(ticket)
            
            return Response({
                'success': True,
                'message': 'Your message has been sent successfully. We will get back to you soon.'
            }, status=status.HTTP_201_CREATED)
            
        except Exception as e:
            logger.error(f"创建支持工单时出错: {str(e)}", exc_info=True)
            return Response({
                'success': False,
                'error': 'Failed to send your message. Please try again later.'
            }, status=status.HTTP_500_INTERNAL_SERVER_ERROR)
    
    def _send_notification_email(self, ticket):
        """Send notification emails to admin and user"""
        try:
            # Disable SSL verification in development environment
            if settings.DEBUG:
                import ssl
                ssl._create_default_https_context = ssl._create_unverified_context
            
            # Create SMTP connection
            import smtplib
            smtp = smtplib.SMTP_SSL(settings.EMAIL_HOST, settings.EMAIL_PORT, timeout=5)
            smtp.login(settings.EMAIL_HOST_USER, settings.EMAIL_HOST_PASSWORD)
            
            # Create email content for admin
            from email.mime.text import MIMEText
            from email.header import Header
            
            admin_message = MIMEText(f"""
            A new support request has been submitted:
            
            From: {ticket.email}
            Subject: {ticket.subject}
            
            Message:
            {ticket.message}
            
            Time: {ticket.created_at}
            """, 'plain', 'utf-8')
            
            admin_message['Subject'] = Header('New Support Request: ' + ticket.subject, 'utf-8')
            admin_message['From'] = settings.DEFAULT_FROM_EMAIL
            admin_message['To'] = settings.SUPPORT_EMAIL
            
            # Send admin email
            smtp.sendmail(settings.DEFAULT_FROM_EMAIL, [settings.SUPPORT_EMAIL], admin_message.as_string())
            
            # Create email content for user
            user_message = MIMEText(f"""
            Dear User,
            
            Thank you for contacting us. We have received your message and will get back to you as soon as possible.
            
            Your message details:
            Subject: {ticket.subject}
            Time: {ticket.created_at}
            
            Please do not reply to this email. If you have additional information to provide, please submit a new support request.
            
            Best regards,
            The Chengyu App Support Team
            """, 'plain', 'utf-8')
            
            user_message['Subject'] = Header("We've received your message: " + ticket.subject, 'utf-8')
            user_message['From'] = settings.DEFAULT_FROM_EMAIL
            user_message['To'] = ticket.email
            
            # Send user email
            smtp.sendmail(settings.DEFAULT_FROM_EMAIL, [ticket.email], user_message.as_string())
            
            # Close SMTP connection
            smtp.quit()
            
            logger.info(f"Support ticket notification emails sent: {ticket.id}")
            
        except Exception as e:
            logger.error(f"Error sending notification emails: {str(e)}", exc_info=True)
            # Don't raise exception as this shouldn't affect main functionality

class FAQViewSet(viewsets.ReadOnlyModelViewSet):
    serializer_class = FAQSerializer
    permission_classes = [permissions.AllowAny]
    
    def get_queryset(self):
        return FAQ.objects.filter(is_active=True).order_by('order') 