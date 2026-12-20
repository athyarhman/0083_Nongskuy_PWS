'use strict';

const { Model } = require('sequelize');

module.exports = (sequelize, DataTypes) => {
  class RefreshToken extends Model {
    static associate(models) {
      RefreshToken.belongsTo(models.User, {
        foreignKey: 'userId',
        as: 'user',
        onDelete: 'CASCADE',
      });
    }
  }

  RefreshToken.init(
    {
      id: {
        type: DataTypes.BIGINT,
        primaryKey: true,
        autoIncrement: true,
      },
      userId: {
        type: DataTypes.BIGINT,
        allowNull: false,
        field: 'user_id',
      },
      jti: {
        type: DataTypes.STRING(80),
        allowNull: false,
      },
      // Hanya hash SHA-256 dari refresh token yang disimpan di database.
      tokenHash: {
        type: DataTypes.STRING(128),
        allowNull: false,
        unique: true,
        field: 'token_hash',
      },
      expiresAt: {
        type: DataTypes.DATE,
        allowNull: false,
        field: 'expires_at',
      },
      revokedAt: {
        type: DataTypes.DATE,
        allowNull: true,
        field: 'revoked_at',
      },
    },
    {
      sequelize,
      tableName: 'refresh_tokens',
      underscored: true,
      timestamps: true,
      createdAt: true,
      updatedAt: false,
      indexes: [{ name: 'idx_refresh_tokens_user', fields: ['user_id'] }],
    },
  );

  return RefreshToken;
};
