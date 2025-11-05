from django.contrib import admin
from .models import MovieReview, Watchlist, ReviewReaction, ReviewComment

@admin.register(MovieReview)
class MovieReviewAdmin(admin.ModelAdmin):
    list_display = ("user", "movie_title", "movie_id", "rating", "created_at")
    list_filter = ("rating", "created_at")
    search_fields = ("user__username", "movie_title", "movie_id")

@admin.register(Watchlist)
class WatchlistAdmin(admin.ModelAdmin):
    list_display = ("user", "movie_title", "movie_id", "status", "progress", "added_date")
    list_filter = ("status", "added_date")
    search_fields = ("user__username", "movie_title", "movie_id")

@admin.register(ReviewReaction)
class ReviewReactionAdmin(admin.ModelAdmin):
    list_display = ("user", "review", "type", "created_at")
    list_filter = ("type", "created_at")
    search_fields = ("user__username", "review__movie_title")

@admin.register(ReviewComment)
class ReviewCommentAdmin(admin.ModelAdmin):
    list_display = ("user", "review", "parent_comment", "created_at")
    list_filter = ("created_at",)
    search_fields = ("user__username", "review__movie_title", "comment_text")
