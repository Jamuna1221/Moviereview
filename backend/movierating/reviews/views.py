from rest_framework import viewsets, status
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticatedOrReadOnly, IsAuthenticated
from django.db.models import Count, Avg
from .models import MovieReview, Watchlist, ReviewReaction, ReviewComment
from .serializers import (
    MovieReviewSerializer,
    WatchlistSerializer,
    ReviewReactionSerializer,
    ReviewCommentSerializer,
)
from .tmdb_service import TMDBService


class MovieReviewViewSet(viewsets.ModelViewSet):
    queryset = MovieReview.objects.all()
    serializer_class = MovieReviewSerializer
    permission_classes = [IsAuthenticatedOrReadOnly]
    
    def get_serializer_context(self):
        context = super().get_serializer_context()
        context['request'] = self.request
        return context
    
    def create(self, request, *args, **kwargs):
        if not request.user.is_authenticated:
            return Response(
                {'error': 'Authentication required to submit reviews'},
                status=status.HTTP_401_UNAUTHORIZED
            )
        
        # Prevent duplicate reviews from same user for the same movie (friendly message)
        mid = str(request.data.get('movie_id', '')).strip()
        if mid:
            existing = MovieReview.objects.filter(user=request.user, movie_id=mid).first()
            if existing:
                return Response(
                    {'error': 'You have already reviewed this movie. Please edit your review instead.', 'review_id': existing.id},
                    status=status.HTTP_400_BAD_REQUEST,
                )
        
        data = request.data.copy()
        data['movie_id'] = mid
        data['movie_title'] = str(data.get('movie_title', '')).strip()
        serializer = self.get_serializer(data=data)
        
        if serializer.is_valid():
            serializer.save(user=request.user)
            
            return Response(
                {
                    'message': 'Review submitted successfully',
                    'data': serializer.data
                },
                status=status.HTTP_201_CREATED
            )
        
        return Response(
            {
                'message': 'Validation failed',
                'errors': serializer.errors
            },
            status=status.HTTP_400_BAD_REQUEST
        )
    
    def update(self, request, *args, **kwargs):
        instance = self.get_object()
        
        # Only allow users to edit their own reviews
        if instance.user != request.user:
            return Response(
                {'error': 'You can only edit your own reviews'},
                status=status.HTTP_403_FORBIDDEN
            )
        
        serializer = self.get_serializer(instance, data=request.data, partial=True)
        
        if serializer.is_valid():
            serializer.save()
            return Response({
                'message': 'Review updated successfully',
                'data': serializer.data
            })
        
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)
    
    def destroy(self, request, *args, **kwargs):
        instance = self.get_object()
        
        # Only allow users to delete their own reviews
        if instance.user != request.user:
            return Response(
                {'error': 'You can only delete your own reviews'},
                status=status.HTTP_403_FORBIDDEN
            )
        
        instance.delete()
        return Response(
            {'message': 'Review deleted successfully'},
            status=status.HTTP_204_NO_CONTENT
        )
    
    @action(detail=False, methods=['get'], permission_classes=[IsAuthenticated])
    def my_reviews(self, request):
        """Get all reviews by the authenticated user"""
        reviews = MovieReview.objects.filter(user=request.user)
        serializer = self.get_serializer(reviews, many=True)
        return Response(serializer.data)
    
    @action(detail=False, methods=['get'])
    def popular(self, request):
        """Get popular movies from TMDB, augmented with our user rating averages."""
        page = request.query_params.get('page', 1)
        movies = TMDBService.get_popular_movies(page)
        movies = self._attach_user_ratings(movies)
        return Response(movies)
    
    @action(detail=False, methods=['get'])
    def trending(self, request):
        """Get trending movies from TMDB, augmented with our user rating averages."""
        movies = TMDBService.get_trending_movies()
        movies = self._attach_user_ratings(movies)
        # Reorder by our user avg rating desc, then by count desc; items without ratings go last
        try:
            results = movies.get('results', []) if movies else []
            def sort_key(item):
                avg = item.get('user_rating_avg')
                count = item.get('user_rating_count') or 0
                has = 0 if (avg is not None and count > 0) else 1
                return (has, -(avg or 0), -count)
            results.sort(key=sort_key)
            movies['results'] = results
        except Exception:
            pass
        return Response(movies)
    
    @action(detail=False, methods=['get'])
    def search(self, request):
        """Search movies from TMDB, augmented with our user rating averages."""
        query = request.query_params.get('query', '')
        if not query:
            return Response({'error': 'Query parameter required'}, status=400)
        movies = TMDBService.search_movies(query)
        movies = self._attach_user_ratings(movies)
        return Response(movies)
    
    @action(detail=True, methods=['get'])
    def movie_details(self, request, pk=None):
        """Get specific movie details from TMDB"""
        movie = TMDBService.get_movie_details(pk)
        if movie:
            reviews_qs = MovieReview.objects.filter(movie_id=pk)
            movie['user_reviews'] = MovieReviewSerializer(reviews_qs, many=True).data
            agg = reviews_qs.aggregate(avg=Avg('rating'), count=Count('id'))
            movie['user_rating_avg'] = float(agg['avg']) if agg['avg'] is not None else None
            movie['user_rating_count'] = agg['count']
        return Response(movie)

    @action(detail=True, methods=['post'], permission_classes=[IsAuthenticated])
    def react(self, request, pk=None):
        """Toggle a reaction on a review: type in ['like','helpful','funny']"""
        review = self.get_object()
        rtype = request.data.get('type')
        valid = dict(ReviewReaction.TYPE_CHOICES)
        if rtype not in valid:
            return Response({'error': 'Invalid reaction type'}, status=400)
        obj, created = ReviewReaction.objects.get_or_create(
            user=request.user, review=review, type=rtype
        )
        if not created:
            obj.delete()
            toggled = 'removed'
        else:
            toggled = 'added'
        counts = review.reactions.values('type').annotate(c=Count('id'))
        return Response({'message': f'Reaction {toggled}', 'counts': {x['type']: x['c'] for x in counts}}, status=200)

    @action(detail=True, methods=['get'])
    def reaction_counts(self, request, pk=None):
        review = self.get_object()
        counts = review.reactions.values('type').annotate(c=Count('id'))
        data = {'like': 0, 'helpful': 0, 'funny': 0}
        for x in counts:
            data[x['type']] = x['c']
        return Response(data)

    @action(detail=True, methods=['get'])
    def comments(self, request, pk=None):
        review = self.get_object()
        top = ReviewComment.objects.filter(review=review, parent_comment__isnull=True).order_by('created_at')
        serializer = ReviewCommentSerializer(top, many=True)
        return Response(serializer.data)

    @action(detail=True, methods=['post'], permission_classes=[IsAuthenticated])
    def add_comment(self, request, pk=None):
        review = self.get_object()
        parent_id = request.data.get('parent_comment')
        data = {
            'comment_text': request.data.get('comment_text', ''),
            'parent_comment': parent_id,
        }
        serializer = ReviewCommentSerializer(data=data)
        if serializer.is_valid():
            parent = None
            if parent_id:
                try:
                    parent = ReviewComment.objects.get(id=parent_id, review=review)
                except ReviewComment.DoesNotExist:
                    return Response({'error': 'Parent comment not found'}, status=404)
            comment = ReviewComment.objects.create(
                user=request.user, review=review, parent_comment=parent, comment_text=serializer.validated_data['comment_text']
            )
            return Response(ReviewCommentSerializer(comment).data, status=201)
        return Response(serializer.errors, status=400)

    @action(detail=False, methods=['delete'], url_path='comments/(?P<comment_id>[^/.]+)', permission_classes=[IsAuthenticated])
    def delete_comment(self, request, comment_id=None):
        try:
            comment = ReviewComment.objects.get(id=comment_id, user=request.user)
        except ReviewComment.DoesNotExist:
            return Response({'error': 'Comment not found'}, status=404)
        comment.delete()
        return Response(status=204)


    def _attach_user_ratings(self, movies_payload):
        """Helper to attach our user avg/count to a TMDB list payload (results array)."""
        try:
            results = movies_payload.get('results', []) if movies_payload else []
            ids = [str(item.get('id')) for item in results if item.get('id') is not None]
            if not ids:
                return movies_payload
            agg = (
                MovieReview.objects.filter(movie_id__in=ids)
                .values('movie_id')
                .annotate(avg=Avg('rating'), count=Count('id'))
            )
            mapping = {row['movie_id']: row for row in agg}
            for item in results:
                mid = str(item.get('id'))
                row = mapping.get(mid)
                if row:
                    item['user_rating_avg'] = float(row['avg']) if row['avg'] is not None else None
                    item['user_rating_count'] = row['count']
                else:
                    item['user_rating_avg'] = None
                    item['user_rating_count'] = 0
        except Exception:
            # Fail-safe: return original payload if anything goes wrong
            return movies_payload
        return movies_payload


class WatchlistViewSet(viewsets.ModelViewSet):
    serializer_class = WatchlistSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        return Watchlist.objects.filter(user=self.request.user).order_by('-added_date')

    def create(self, request, *args, **kwargs):
        data = request.data.copy()
        data['movie_id'] = str(data.get('movie_id', '')).strip()
        serializer = self.get_serializer(data=data)
        serializer.is_valid(raise_exception=True)
        # prevent duplicates gracefully
        obj, created = Watchlist.objects.get_or_create(
            user=request.user,
            movie_id=serializer.validated_data['movie_id'],
            defaults={
                'movie_title': serializer.validated_data.get('movie_title', ''),
                'status': serializer.validated_data.get('status', 'want_to_watch'),
                'progress': serializer.validated_data.get('progress', 0),
            },
        )
        if not created:
            return Response({'message': 'Already in watchlist', 'data': WatchlistSerializer(obj).data}, status=200)
        headers = self.get_success_headers(WatchlistSerializer(obj).data)
        return Response({'message': 'Added to watchlist', 'data': WatchlistSerializer(obj).data}, status=201, headers=headers)

    def perform_create(self, serializer):
        serializer.save(user=self.request.user)

    @action(detail=True, methods=['post'])
    def set_status(self, request, pk=None):
        item = self.get_object()
        status_value = request.data.get('status')
        if status_value not in dict(Watchlist.STATUS_CHOICES):
            return Response({'error': 'Invalid status'}, status=400)
        item.status = status_value
        if status_value == 'watched':
            item.progress = 100
        item.save(update_fields=['status', 'progress'])
        return Response({'message': 'Status updated', 'data': WatchlistSerializer(item).data})

    @action(detail=True, methods=['post'])
    def set_progress(self, request, pk=None):
        item = self.get_object()
        try:
            progress = int(request.data.get('progress', 0))
        except (TypeError, ValueError):
            return Response({'error': 'Progress must be an integer'}, status=400)
        if progress < 0 or progress > 100:
            return Response({'error': 'Progress must be between 0 and 100'}, status=400)
        item.progress = progress
        if progress >= 100:
            item.status = 'watched'
        elif progress > 0 and item.status == 'want_to_watch':
            item.status = 'watching'
        item.save(update_fields=['progress', 'status'])
        return Response({'message': 'Progress updated', 'data': WatchlistSerializer(item).data})

    @action(detail=False, methods=['get'])
    def stats(self, request):
        qs = self.get_queryset()
        counts = qs.values('status').annotate(count=Count('id'))
        data = {c['status']: c['count'] for c in counts}
        total = qs.count()
        return Response({'total': total, 'by_status': data})


class TopRatedViewSet(viewsets.ViewSet):
    permission_classes = [IsAuthenticatedOrReadOnly]

    def list(self, request):
        """Return top rated movies based on our users' reviews only.
        Query params: limit (default 20), min_count (default 1)
        """
        try:
            limit = int(request.query_params.get('limit', 20))
            min_count = int(request.query_params.get('min_count', 1))
        except ValueError:
            return Response({'error': 'Invalid query params'}, status=400)

        agg = (
            MovieReview.objects.values('movie_id')
            .annotate(avg=Avg('rating'), count=Count('id'))
            .filter(count__gte=min_count)
            .order_by('-avg', '-count')[: max(1, min(limit, 100))]
        )

        results = []
        for row in agg:
            mid = row['movie_id']
            details = TMDBService.get_movie_details(mid) or {}
            results.append({
                'id': int(mid) if str(mid).isdigit() else mid,
                'title': details.get('title') or details.get('name') or '',
                'poster_path': details.get('poster_path'),
                'release_date': details.get('release_date') or details.get('first_air_date'),
                'overview': details.get('overview') or '',
                'user_rating_avg': float(row['avg']) if row['avg'] is not None else None,
                'user_rating_count': row['count'],
            })
        return Response({'results': results})
