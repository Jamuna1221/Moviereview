import requests

class TMDBService:
    BASE_URL = "https://api.themoviedb.org/3"
    API_KEY = "eeb8588e31f724e3150641b760a6552a"  # Get from themoviedb.org
    IMAGE_BASE_URL = "https://image.tmdb.org/t/p/w500"
    
    @classmethod
    def search_movies(cls, query):
        url = f"{cls.BASE_URL}/search/movie"
        params = {
            'api_key': cls.API_KEY,
            'query': query,
            'language': 'en-US'
        }
        response = requests.get(url, params=params)
        return response.json() if response.status_code == 200 else None
    
    @classmethod
    def get_popular_movies(cls, page=1):
        url = f"{cls.BASE_URL}/movie/popular"
        params = {
            'api_key': cls.API_KEY,
            'page': page,
            'language': 'en-US'
        }
        response = requests.get(url, params=params)
        return response.json() if response.status_code == 200 else None
    
    @classmethod
    def get_trending_movies(cls):
        url = f"{cls.BASE_URL}/trending/movie/week"
        params = {'api_key': cls.API_KEY}
        response = requests.get(url, params=params)
        return response.json() if response.status_code == 200 else None
    
    @classmethod
    def get_movie_details(cls, movie_id):
        url = f"{cls.BASE_URL}/movie/{movie_id}"
        params = {'api_key': cls.API_KEY}
        response = requests.get(url, params=params)
        return response.json() if response.status_code == 200 else None
