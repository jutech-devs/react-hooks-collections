import { useState, useCallback, useMemo } from 'react';

interface UserRating {
  userId: string;
  itemId: string;
  rating: number;
  timestamp?: number;
}

interface RecommendationResult {
  itemId: string;
  score: number;
  reason: string;
  confidence: number;
}

interface UserProfile {
  userId: string;
  preferences: Record<string, number>;
  demographics?: Record<string, any>;
  behavior?: {
    clickRate: number;
    sessionDuration: number;
    purchaseHistory: string[];
  };
}

interface ItemFeatures {
  itemId: string;
  category: string;
  tags: string[];
  features: Record<string, number>;
  popularity: number;
}

interface UseRecommendationEngineReturn {
  isTraining: boolean;
  addRating: (rating: UserRating) => void;
  addUserProfile: (profile: UserProfile) => void;
  addItemFeatures: (item: ItemFeatures) => void;
  getRecommendations: (userId: string, limit?: number) => RecommendationResult[];
  getSimilarItems: (itemId: string, limit?: number) => RecommendationResult[];
  getSimilarUsers: (userId: string, limit?: number) => { userId: string; similarity: number }[];
  trainModel: () => Promise<void>;
  predictRating: (userId: string, itemId: string) => number;
  getPopularItems: (category?: string, limit?: number) => RecommendationResult[];
  explainRecommendation: (userId: string, itemId: string) => string;
}

export function useRecommendationEngine(): UseRecommendationEngineReturn {
  const [ratings, setRatings] = useState<UserRating[]>([]);
  const [userProfiles, setUserProfiles] = useState<Map<string, UserProfile>>(new Map());
  const [itemFeatures, setItemFeatures] = useState<Map<string, ItemFeatures>>(new Map());
  const [isTraining, setIsTraining] = useState(false);
  const [userItemMatrix, setUserItemMatrix] = useState<Map<string, Map<string, number>>>(new Map());

  // Collaborative Filtering Matrix
  const buildUserItemMatrix = useCallback(() => {
    const matrix = new Map<string, Map<string, number>>();
    
    ratings.forEach(rating => {
      if (!matrix.has(rating.userId)) {
        matrix.set(rating.userId, new Map());
      }
      matrix.get(rating.userId)!.set(rating.itemId, rating.rating);
    });

    setUserItemMatrix(matrix);
    return matrix;
  }, [ratings]);

  // Cosine Similarity
  const calculateCosineSimilarity = useCallback((vectorA: Map<string, number>, vectorB: Map<string, number>): number => {
    const commonItems = new Set([...vectorA.keys()].filter(item => vectorB.has(item)));
    
    if (commonItems.size === 0) return 0;

    let dotProduct = 0;
    let normA = 0;
    let normB = 0;

    commonItems.forEach(item => {
      const ratingA = vectorA.get(item)!;
      const ratingB = vectorB.get(item)!;
      
      dotProduct += ratingA * ratingB;
      normA += ratingA * ratingA;
      normB += ratingB * ratingB;
    });

    if (normA === 0 || normB === 0) return 0;
    
    return dotProduct / (Math.sqrt(normA) * Math.sqrt(normB));
  }, []);

  // Pearson Correlation
  const calculatePearsonCorrelation = useCallback((vectorA: Map<string, number>, vectorB: Map<string, number>): number => {
    const commonItems = [...vectorA.keys()].filter(item => vectorB.has(item));
    
    if (commonItems.length < 2) return 0;

    const avgA = commonItems.reduce((sum, item) => sum + vectorA.get(item)!, 0) / commonItems.length;
    const avgB = commonItems.reduce((sum, item) => sum + vectorB.get(item)!, 0) / commonItems.length;

    let numerator = 0;
    let denomA = 0;
    let denomB = 0;

    commonItems.forEach(item => {
      const diffA = vectorA.get(item)! - avgA;
      const diffB = vectorB.get(item)! - avgB;
      
      numerator += diffA * diffB;
      denomA += diffA * diffA;
      denomB += diffB * diffB;
    });

    if (denomA === 0 || denomB === 0) return 0;
    
    return numerator / Math.sqrt(denomA * denomB);
  }, []);

  const addRating = useCallback((rating: UserRating) => {
    setRatings(prev => {
      const filtered = prev.filter(r => !(r.userId === rating.userId && r.itemId === rating.itemId));
      return [...filtered, { ...rating, timestamp: rating.timestamp || Date.now() }];
    });
  }, []);

  const addUserProfile = useCallback((profile: UserProfile) => {
    setUserProfiles(prev => new Map(prev).set(profile.userId, profile));
  }, []);

  const addItemFeatures = useCallback((item: ItemFeatures) => {
    setItemFeatures(prev => new Map(prev).set(item.itemId, item));
  }, []);

  const getSimilarUsers = useCallback((userId: string, limit: number = 10) => {
    const matrix = userItemMatrix.size > 0 ? userItemMatrix : buildUserItemMatrix();
    const userRatings = matrix.get(userId);
    
    if (!userRatings) return [];

    const similarities: { userId: string; similarity: number }[] = [];

    matrix.forEach((otherUserRatings, otherUserId) => {
      if (otherUserId !== userId) {
        const similarity = calculatePearsonCorrelation(userRatings, otherUserRatings);
        if (similarity > 0) {
          similarities.push({ userId: otherUserId, similarity });
        }
      }
    });

    return similarities
      .sort((a, b) => b.similarity - a.similarity)
      .slice(0, limit);
  }, [userItemMatrix, buildUserItemMatrix, calculatePearsonCorrelation]);

  const getSimilarItems = useCallback((itemId: string, limit: number = 10): RecommendationResult[] => {
    const targetItem = itemFeatures.get(itemId);
    if (!targetItem) return [];

    const similarities: RecommendationResult[] = [];

    itemFeatures.forEach((item, id) => {
      if (id !== itemId) {
        let similarity = 0;
        
        // Category similarity
        if (item.category === targetItem.category) {
          similarity += 0.3;
        }

        // Tag similarity (Jaccard similarity)
        const commonTags = item.tags.filter(tag => targetItem.tags.indexOf(tag) !== -1);
        const unionTags = new Set([...item.tags, ...targetItem.tags]);
        const tagSimilarity = commonTags.length / unionTags.size;
        similarity += tagSimilarity * 0.4;

        // Feature similarity (cosine similarity)
        const featureKeys = new Set([...Object.keys(item.features), ...Object.keys(targetItem.features)]);
        let dotProduct = 0;
        let normA = 0;
        let normB = 0;

        featureKeys.forEach(key => {
          const valueA = item.features[key] || 0;
          const valueB = targetItem.features[key] || 0;
          
          dotProduct += valueA * valueB;
          normA += valueA * valueA;
          normB += valueB * valueB;
        });

        if (normA > 0 && normB > 0) {
          const featureSimilarity = dotProduct / (Math.sqrt(normA) * Math.sqrt(normB));
          similarity += featureSimilarity * 0.3;
        }

        if (similarity > 0.1) {
          similarities.push({
            itemId: id,
            score: similarity,
            reason: `Similar to ${itemId} (${Math.round(similarity * 100)}% match)`,
            confidence: similarity,
          });
        }
      }
    });

    return similarities
      .sort((a, b) => b.score - a.score)
      .slice(0, limit);
  }, [itemFeatures]);

  const predictRating = useCallback((userId: string, itemId: string): number => {
    const matrix = userItemMatrix.size > 0 ? userItemMatrix : buildUserItemMatrix();
    const userRatings = matrix.get(userId);
    
    if (!userRatings) return 3; // Default rating

    // If user already rated this item
    if (userRatings.has(itemId)) {
      return userRatings.get(itemId)!;
    }

    // Collaborative filtering prediction
    const similarUsers = getSimilarUsers(userId, 20);
    let weightedSum = 0;
    let similaritySum = 0;

    similarUsers.forEach(({ userId: similarUserId, similarity }) => {
      const similarUserRatings = matrix.get(similarUserId);
      if (similarUserRatings?.has(itemId)) {
        const rating = similarUserRatings.get(itemId)!;
        weightedSum += similarity * rating;
        similaritySum += Math.abs(similarity);
      }
    });

    if (similaritySum === 0) {
      // Fallback to item average or user average
      const userAvg = Array.from(userRatings.values()).reduce((sum, rating) => sum + rating, 0) / userRatings.size;
      return userAvg || 3;
    }

    return Math.max(1, Math.min(5, weightedSum / similaritySum));
  }, [userItemMatrix, buildUserItemMatrix, getSimilarUsers]);

  const getPopularItems = useCallback((category?: string, limit: number = 10): RecommendationResult[] => {
    const itemPopularity = new Map<string, { count: number; avgRating: number }>();

    ratings.forEach(rating => {
      const item = itemFeatures.get(rating.itemId);
      if (!category || item?.category === category) {
        if (!itemPopularity.has(rating.itemId)) {
          itemPopularity.set(rating.itemId, { count: 0, avgRating: 0 });
        }
        
        const current = itemPopularity.get(rating.itemId)!;
        const newCount = current.count + 1;
        const newAvgRating = (current.avgRating * current.count + rating.rating) / newCount;
        
        itemPopularity.set(rating.itemId, { count: newCount, avgRating: newAvgRating });
      }
    });

    const popular: RecommendationResult[] = [];
    
    itemPopularity.forEach(({ count, avgRating }, itemId) => {
      // Popularity score combines rating and frequency
      const popularityScore = (avgRating * Math.log(count + 1)) / 5;
      
      popular.push({
        itemId,
        score: popularityScore,
        reason: `Popular item (${count} ratings, ${avgRating.toFixed(1)} avg)`,
        confidence: Math.min(count / 100, 1),
      });
    });

    return popular
      .sort((a, b) => b.score - a.score)
      .slice(0, limit);
  }, [ratings, itemFeatures]);

  const getRecommendations = useCallback((userId: string, limit: number = 10): RecommendationResult[] => {
    const matrix = userItemMatrix.size > 0 ? userItemMatrix : buildUserItemMatrix();
    const userRatings = matrix.get(userId);
    
    if (!userRatings) return getPopularItems(undefined, limit);

    const recommendations: RecommendationResult[] = [];
    const ratedItems = new Set(userRatings.keys());

    // Get all items not rated by the user
    const allItems = new Set<string>();
    matrix.forEach(ratings => {
      ratings.forEach((_, itemId) => allItems.add(itemId));
    });

    allItems.forEach(itemId => {
      if (!ratedItems.has(itemId)) {
        const predictedRating = predictRating(userId, itemId);
        
        if (predictedRating > 3.5) {
          let reason = 'Based on similar users';
          
          // Add content-based reasoning
          const item = itemFeatures.get(itemId);
          if (item) {
            const userProfile = userProfiles.get(userId);
            if (userProfile?.preferences[item.category]) {
              reason += ` and your interest in ${item.category}`;
            }
          }

          recommendations.push({
            itemId,
            score: predictedRating,
            reason,
            confidence: Math.min(predictedRating / 5, 1),
          });
        }
      }
    });

    return recommendations
      .sort((a, b) => b.score - a.score)
      .slice(0, limit);
  }, [userItemMatrix, buildUserItemMatrix, predictRating, getPopularItems, itemFeatures, userProfiles]);

  const explainRecommendation = useCallback((userId: string, itemId: string): string => {
    const userRatings = userItemMatrix.get(userId);
    const item = itemFeatures.get(itemId);
    const userProfile = userProfiles.get(userId);

    let explanation = `We recommend this item because: `;
    const reasons: string[] = [];

    // Similar users liked it
    const similarUsers = getSimilarUsers(userId, 5);
    const usersWhoLikedIt = similarUsers.filter(({ userId: similarUserId }) => {
      const similarUserRatings = userItemMatrix.get(similarUserId);
      return similarUserRatings?.get(itemId) && similarUserRatings.get(itemId)! >= 4;
    });

    if (usersWhoLikedIt.length > 0) {
      reasons.push(`${usersWhoLikedIt.length} similar users rated it highly`);
    }

    // Category preference
    if (item && userProfile?.preferences[item.category]) {
      reasons.push(`you've shown interest in ${item.category}`);
    }

    // Similar items you liked
    if (userRatings && item) {
      const likedItems = Array.from(userRatings.entries())
        .filter(([_, rating]) => rating >= 4)
        .map(([itemId]) => itemId);

      const similarLikedItems = likedItems.filter(likedItemId => {
        const similarItems = getSimilarItems(likedItemId, 10);
        return similarItems.some(sim => sim.itemId === itemId && sim.score > 0.5);
      });

      if (similarLikedItems.length > 0) {
        reasons.push(`it's similar to items you've liked before`);
      }
    }

    if (reasons.length === 0) {
      reasons.push(`it's popular among other users`);
    }

    return explanation + reasons.join(', ') + '.';
  }, [userItemMatrix, itemFeatures, userProfiles, getSimilarUsers, getSimilarItems]);

  const trainModel = useCallback(async (): Promise<void> => {
    setIsTraining(true);
    
    try {
      // Simulate training delay
      await new Promise(resolve => setTimeout(resolve, 1000));
      
      // Build the user-item matrix
      buildUserItemMatrix();
      
      // In a real implementation, you might:
      // - Perform matrix factorization (SVD, NMF)
      // - Train deep learning models
      // - Optimize hyperparameters
      
    } finally {
      setIsTraining(false);
    }
  }, [buildUserItemMatrix]);

  return {
    isTraining,
    addRating,
    addUserProfile,
    addItemFeatures,
    getRecommendations,
    getSimilarItems,
    getSimilarUsers,
    trainModel,
    predictRating,
    getPopularItems,
    explainRecommendation,
  };
}