from rest_framework import serializers
from .models import MovieReview, Watchlist, ReviewReaction, ReviewComment
from django.contrib.auth.models import User
from django.db.models import Count

class MovieReviewSerializer(serializers.ModelSerializer):
    username = serializers.CharField(source='user.username', read_only=True)
    reaction_counts = serializers.SerializerMethodField(read_only=True)
    comments_count = serializers.SerializerMethodField(read_only=True)
    
    class Meta:
        model = MovieReview
        fields = ['id', 'username', 'movie_id', 'movie_title', 'rating', 'review_text', 'created_at', 'updated_at', 'reaction_counts', 'comments_count']
        read_only_fields = ['id', 'username', 'created_at', 'updated_at', 'reaction_counts', 'comments_count']
    
    def get_reaction_counts(self, obj):
        # aggregate counts by type
        counts = {'like': 0, 'helpful': 0, 'funny': 0}
        for r in obj.reactions.values('type').annotate(c=Count('id')):
            counts[r['type']] = r['c']
        return counts

    def get_comments_count(self, obj):
        return obj.comments.count()

    def validate_rating(self, value):
        if not isinstance(value, int):
            raise serializers.ValidationError("Rating must be an integer")
        if value < 1 or value > 5:
            raise serializers.ValidationError("Rating must be between 1 and 5")
        return value
    
    def validate_review_text(self, value):
        if len(value.strip()) < 10:
            raise serializers.ValidationError("Review must be at least 10 characters long")
        if len(value) > 2000:
            raise serializers.ValidationError("Review must not exceed 2000 characters")
        return value
    
    def validate_movie_title(self, value):
        if len(value.strip()) < 1:
            raise serializers.ValidationError("Movie title cannot be empty")
        return value

    def validate(self, attrs):
        # Normalize fields
        attrs['movie_id'] = str(attrs.get('movie_id', '')).strip()
        attrs['movie_title'] = attrs.get('movie_title', '').strip()
        request = self.context.get('request')
        # Only enforce duplicate rule on create
        if request and request.user and request.user.is_authenticated and not self.instance:
            if MovieReview.objects.filter(user=request.user, movie_id=attrs['movie_id']).exists():
                raise serializers.ValidationError({'non_field_errors': ['You have already reviewed this movie. Please edit your review instead.']})
        return attrs


class WatchlistSerializer(serializers.ModelSerializer):
    username = serializers.CharField(source='user.username', read_only=True)

    class Meta:
        model = Watchlist
        fields = ['id', 'username', 'movie_id', 'movie_title', 'status', 'progress', 'added_date']
        read_only_fields = ['id', 'username', 'added_date']

    def validate_status(self, value):
        choices = [c[0] for c in Watchlist.STATUS_CHOICES]
        if value not in choices:
            raise serializers.ValidationError('Invalid status')
        return value

    def validate_progress(self, value):
        if value < 0 or value > 100:
            raise serializers.ValidationError('Progress must be between 0 and 100')
        return value


class ReviewReactionSerializer(serializers.ModelSerializer):
    username = serializers.CharField(source='user.username', read_only=True)

    class Meta:
        model = ReviewReaction
        fields = ['id', 'username', 'type', 'created_at']
        read_only_fields = ['id', 'username', 'created_at']


class ReviewCommentSerializer(serializers.ModelSerializer):
    username = serializers.CharField(source='user.username', read_only=True)
    replies = serializers.SerializerMethodField()

    class Meta:
        model = ReviewComment
        fields = ['id', 'username', 'comment_text', 'parent_comment', 'created_at', 'updated_at', 'replies']
        read_only_fields = ['id', 'username', 'created_at', 'updated_at', 'replies']

    def get_replies(self, obj):
        qs = obj.replies.all().order_by('created_at')[:20]
        return ReviewCommentSerializer(qs, many=True, context=self.context).data

    def validate_comment_text(self, value):
        v = value.strip()
        if len(v) < 1:
            raise serializers.ValidationError('Comment cannot be empty')
        if len(v) > 1000:
            raise serializers.ValidationError('Comment too long (max 1000 chars)')
        return v
