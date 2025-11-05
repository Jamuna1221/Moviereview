from django.db import models
from django.contrib.auth.models import User
from django.core.validators import MinValueValidator, MaxValueValidator

class MovieReview(models.Model):
    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name='reviews')
    movie_id = models.CharField(max_length=50)
    movie_title = models.CharField(max_length=255)
    rating = models.IntegerField(
        validators=[MinValueValidator(1), MaxValueValidator(5)],
        help_text="Rating must be between 1 and 5"
    )
    review_text = models.TextField()
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    
    class Meta:
        ordering = ['-created_at']
        unique_together = ['user', 'movie_id']
    
    def __str__(self):
        return f"{self.movie_title} - {self.user.username} ({self.rating}/5)"


class Watchlist(models.Model):
    STATUS_CHOICES = [
        ('want_to_watch', 'Want to Watch'),
        ('watching', 'Watching'),
        ('watched', 'Watched'),
    ]

    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name='watchlist_items')
    movie_id = models.CharField(max_length=50)
    movie_title = models.CharField(max_length=255)
    added_date = models.DateTimeField(auto_now_add=True)
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='want_to_watch')
    progress = models.IntegerField(default=0, validators=[MinValueValidator(0), MaxValueValidator(100)])

    class Meta:
        ordering = ['-added_date']
        unique_together = ['user', 'movie_id']
        indexes = [
            models.Index(fields=['user', 'movie_id']),
            models.Index(fields=['user', 'status']),
        ]

    def __str__(self):
        return f"{self.movie_title} - {self.user.username} [{self.status}]"


class ReviewReaction(models.Model):
    LIKE = 'like'
    HELPFUL = 'helpful'
    FUNNY = 'funny'
    TYPE_CHOICES = [
        (LIKE, 'Like'),
        (HELPFUL, 'Helpful'),
        (FUNNY, 'Funny'),
    ]
    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name='review_reactions')
    review = models.ForeignKey(MovieReview, on_delete=models.CASCADE, related_name='reactions')
    type = models.CharField(max_length=16, choices=TYPE_CHOICES)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        unique_together = [('user', 'review', 'type')]
        indexes = [
            models.Index(fields=['review', 'type']),
            models.Index(fields=['user']),
        ]
        ordering = ['-created_at']

    def __str__(self):
        return f"{self.user.username} {self.type} {self.review_id}"


class ReviewComment(models.Model):
    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name='review_comments')
    review = models.ForeignKey(MovieReview, on_delete=models.CASCADE, related_name='comments')
    parent_comment = models.ForeignKey('self', null=True, blank=True, on_delete=models.CASCADE, related_name='replies')
    comment_text = models.TextField(max_length=1000)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['created_at']
        indexes = [
            models.Index(fields=['review', 'parent_comment', 'created_at']),
        ]

    def __str__(self):
        return f"Comment by {self.user.username} on review {self.review_id}"
