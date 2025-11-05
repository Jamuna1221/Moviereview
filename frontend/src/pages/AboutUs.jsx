import React, { useState, useEffect } from 'react';
import './AboutUs.css';

const AboutUs = () => {
  const [activeFeature, setActiveFeature] = useState(0);
  const [stats, setStats] = useState({
    reviews: 0,
    users: 0,
    movies: 0,
    ratings: 0
  });

  // Animate counter effect
  useEffect(() => {
    const targets = { reviews: 15000, users: 2500, movies: 8000, ratings: 25000 };
    const duration = 2000;
    const increment = 50;

    Object.keys(targets).forEach(key => {
      const target = targets[key];
      const step = target / (duration / increment);
      let current = 0;
      
      const timer = setInterval(() => {
        current += step;
        if (current >= target) {
          current = target;
          clearInterval(timer);
        }
        setStats(prev => ({ ...prev, [key]: Math.floor(current) }));
      }, increment);
    });
  }, []);

  const features = [
    {
      icon: "🎬",
      title: "Movie Discovery",
      description: "Discover trending movies, hidden gems, and classics with our AI-powered recommendation engine.",
      details: "Our advanced algorithm analyzes your viewing history, ratings, and preferences to suggest movies you'll love."
    },
    {
      icon: "⭐",
      title: "Smart Reviews",
      description: "Write detailed reviews with our intelligent rating system and spoiler detection.",
      details: "AI-powered content moderation ensures quality reviews while protecting users from unwanted spoilers."
    },
    {
      icon: "🔥",
      title: "Trending Insights",
      description: "Stay updated with real-time trending movies and industry insights.",
      details: "Get personalized trending lists based on your interests and see what's popular in your region."
    },
    {
      icon: "👥",
      title: "Community",
      description: "Connect with fellow movie enthusiasts and share your passion for cinema.",
      details: "Join discussions, follow favorite reviewers, and build your movie-loving network."
    }
  ];

  const teamMembers = [
    {
      name: "Jamuna Rani C",
      role: "Full-Stack Developer",
      image: "https://via.placeholder.com/200x200?text=JR",
      bio: "Passionate about movies and technology. Built MovieBuzz to connect film enthusiasts worldwide.",
      skills: ["React", "Django","Machine Learning", "Python"]
    },
    {
      name: "Shalvin Felcia A",
      role: "Full-Stack Developer",
      image: "https://via.placeholder.com/200x200?text=AJ",
      bio: "Specializes in recommendation algorithms and content moderation systems.",
      skills: ["React", "Django","Machine Learning", "Python"]
    },
    {
      name: "Sathya A",
      role: "Full-Stack Developer",
      image: "https://via.placeholder.com/200x200?text=SC",
      bio: "Creates beautiful, intuitive interfaces that make movie discovery a joy.",
      skills: ["React", "Django","Machine Learning", "Python"]
    }
  ];

  const milestones = [
    {
      year: "2024",
      title: "MovieBuzz Founded",
      description: "Started with a simple idea to connect movie lovers",
      icon: "🚀"
    },
    {
      year: "2024",
      title: "AI Integration",
      description: "Launched smart recommendation and content moderation",
      icon: "🤖"
    },
    {
      year: "2025",
      title: "Community Growth",
      description: "Reached 10K+ active users and 50K+ reviews",
      icon: "📈"
    },
    {
      year: "2025",
      title: "Mobile App",
      description: "Expanding to mobile platforms for better accessibility",
      icon: "📱"
    }
  ];

  return (
    <div className="about-page">
      {/* Hero Section */}
      <section className="about-hero">
        <div className="hero-content">
          <div className="hero-text">
            <h1>About <span className="brand-highlight">MovieBuzz</span></h1>
            <p className="hero-subtitle">
              Where passion for movies meets cutting-edge technology to create the ultimate film discovery platform.
            </p>
            <div className="hero-stats">
              <div className="stat-item">
                <span className="stat-number">{stats.reviews.toLocaleString()}</span>
                <span className="stat-label">Reviews</span>
              </div>
              <div className="stat-item">
                <span className="stat-number">{stats.users.toLocaleString()}</span>
                <span className="stat-label">Users</span>
              </div>
              <div className="stat-item">
                <span className="stat-number">{stats.movies.toLocaleString()}</span>
                <span className="stat-label">Movies</span>
              </div>
              <div className="stat-item">
                <span className="stat-number">{stats.ratings.toLocaleString()}</span>
                <span className="stat-label">Ratings</span>
              </div>
            </div>
          </div>
          <div className="hero-visual">
            <div className="floating-cards">
              <div className="floating-card card1">🎬</div>
              <div className="floating-card card2">⭐</div>
              <div className="floating-card card3">🍿</div>
              <div className="floating-card card4">🎭</div>
            </div>
          </div>
        </div>
      </section>

      {/* Mission Section */}
      <section className="mission-section">
        <div className="container">
          <h2 className="section-title">Our Mission</h2>
          <div className="mission-content">
            <div className="mission-text">
              <h3>Revolutionizing Movie Discovery</h3>
              <p>
                At MovieBuzz, we believe every great movie deserves to be discovered and every movie lover 
                deserves a platform that understands their taste. We're building more than just a review site—
                we're creating a intelligent ecosystem that connects films with their perfect audience.
              </p>
              <p>
                Our AI-powered platform learns from your preferences, protects you from spoilers, 
                and introduces you to hidden gems you never knew existed.
              </p>
            </div>
            <div className="mission-visual">
              <div className="mission-circle">
                <div className="circle-content">
                  <span className="circle-icon">🎯</span>
                  <span className="circle-text">Smart Discovery</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="features-section">
        <div className="container">
          <h2 className="section-title">Why Choose MovieBuzz?</h2>
          <div className="features-container">
            <div className="features-sidebar">
              {features.map((feature, index) => (
                <div
                  key={index}
                  className={`feature-tab ${activeFeature === index ? 'active' : ''}`}
                  onClick={() => setActiveFeature(index)}
                >
                  <span className="feature-icon">{feature.icon}</span>
                  <span className="feature-name">{feature.title}</span>
                </div>
              ))}
            </div>
            <div className="features-content">
              <div className="feature-display">
                <div className="feature-header">
                  <span className="feature-big-icon">{features[activeFeature].icon}</span>
                  <h3>{features[activeFeature].title}</h3>
                </div>
                <p className="feature-description">{features[activeFeature].description}</p>
                <p className="feature-details">{features[activeFeature].details}</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Timeline Section */}
      <section className="timeline-section">
        <div className="container">
          <h2 className="section-title">Our Journey</h2>
          <div className="timeline">
            {milestones.map((milestone, index) => (
              <div key={index} className="timeline-item">
                <div className="timeline-icon">
                  <span>{milestone.icon}</span>
                </div>
                <div className="timeline-content">
                  <div className="timeline-year">{milestone.year}</div>
                  <h3 className="timeline-title">{milestone.title}</h3>
                  <p className="timeline-description">{milestone.description}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Team Section */}
      <section className="team-section">
        <div className="container">
          <h2 className="section-title">Meet Our Team</h2>
          <div className="team-grid">
            {teamMembers.map((member, index) => (
              <div key={index} className="team-card">
                <div className="team-image">
                  <img src={member.image} alt={member.name} />
                  <div className="team-overlay">
                    <div className="team-skills">
                      {member.skills.map((skill, skillIndex) => (
                        <span key={skillIndex} className="skill-tag">{skill}</span>
                      ))}
                    </div>
                  </div>
                </div>
                <div className="team-info">
                  <h3 className="team-name">{member.name}</h3>
                  <p className="team-role">{member.role}</p>
                  <p className="team-bio">{member.bio}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Values Section */}
      <section className="values-section">
        <div className="container">
          <h2 className="section-title">Our Values</h2>
          <div className="values-grid">
            <div className="value-card">
              <div className="value-icon">🎨</div>
              <h3>Innovation</h3>
              <p>Constantly pushing boundaries with AI and modern technology to enhance your movie experience.</p>
            </div>
            <div className="value-card">
              <div className="value-icon">🤝</div>
              <h3>Community</h3>
              <p>Building a inclusive space where every voice matters and every opinion contributes to our collective wisdom.</p>
            </div>
            <div className="value-card">
              <div className="value-icon">🛡️</div>
              <h3>Trust</h3>
              <p>Protecting your data, preventing spoilers, and maintaining the highest standards of content quality.</p>
            </div>
            <div className="value-card">
              <div className="value-icon">🌍</div>
              <h3>Global</h3>
              <p>Celebrating cinema from all cultures and connecting movie lovers across the world.</p>
            </div>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="cta-section">
        <div className="container">
          <div className="cta-content">
            <h2>Ready to Discover Your Next Favorite Movie?</h2>
            <p>Join thousands of movie enthusiasts on MovieBuzz and never miss a great film again.</p>
            <div className="cta-buttons">
              <a href="/" className="cta-primary">Start Exploring</a>
              <a href="/signup" className="cta-secondary">Join Community</a>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};

export default AboutUs;
