'use strict';

const { Model } = require('sequelize');

module.exports = (sequelize, DataTypes) => {
  class Review extends Model {
    static associate(models) {
      Review.belongsTo(models.Cafe, {
        foreignKey: 'cafeId',
        as: 'cafe',
        onDelete: 'CASCADE',
      });
      Review.belongsTo(models.User, {
        foreignKey: 'userId',
        as: 'user',
        onDelete: 'CASCADE',
      });
      Review.belongsTo(models.HangoutPlan, {
        foreignKey: 'planId',
        as: 'plan',
        onDelete: 'SET NULL',
      });
    }
  }

  Review.init(
    {
      id: {
        type: DataTypes.BIGINT,
        primaryKey: true,
        autoIncrement: true,
      },
      cafeId: {
        type: DataTypes.BIGINT,
        allowNull: false,
        field: 'cafe_id',
      },
      userId: {
        type: DataTypes.BIGINT,
        allowNull: false,
        field: 'user_id',
      },
      planId: {
        type: DataTypes.BIGINT,
        allowNull: true,
        field: 'plan_id',
      },
      rating: {
        type: DataTypes.INTEGER,
        allowNull: false,
        validate: { min: 1, max: 5 },
      },
      comment: {
        type: DataTypes.TEXT,
        allowNull: true,
      },
    },
    {
      sequelize,
      tableName: 'reviews',
      underscored: true,
      timestamps: true,
      indexes: [
        { name: 'idx_reviews_cafe', fields: ['cafe_id'] },
        { name: 'idx_reviews_user', fields: ['user_id'] },
        {
          name: 'reviews_cafe_id_user_id_key',
          unique: true,
          fields: ['cafe_id', 'user_id'],
        },
      ],
    },
  );

  return Review;
};
