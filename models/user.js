'use strict';

const { Model } = require('sequelize');

module.exports = (sequelize, DataTypes) => {
  class User extends Model {
    static associate(models) {
      User.hasMany(models.RefreshToken, {
        foreignKey: 'userId',
        as: 'refreshTokens',
        onDelete: 'CASCADE',
      });
      User.hasMany(models.Cafe, {
        foreignKey: 'createdBy',
        as: 'createdCafes',
        onDelete: 'SET NULL',
      });
      User.hasMany(models.HangoutPlan, {
        foreignKey: 'hostId',
        as: 'hostedPlans',
        onDelete: 'CASCADE',
      });
      User.hasMany(models.PlanParticipant, {
        foreignKey: 'userId',
        as: 'participations',
        onDelete: 'CASCADE',
      });
      User.hasMany(models.Review, {
        foreignKey: 'userId',
        as: 'reviews',
        onDelete: 'CASCADE',
      });
    }
  }

  User.init(
    {
      id: {
        type: DataTypes.BIGINT,
        primaryKey: true,
        autoIncrement: true,
      },
      name: {
        type: DataTypes.STRING(100),
        allowNull: false,
        validate: { len: { args: [3, 100], msg: 'Nama harus 3 sampai 100 karakter' } },
      },
      email: {
        type: DataTypes.STRING(150),
        allowNull: false,
        unique: true,
        validate: { isEmail: { msg: 'Format email tidak valid' } },
      },
      passwordHash: {
        type: DataTypes.STRING(255),
        allowNull: false,
        field: 'password_hash',
      },
      phone: {
        type: DataTypes.STRING(25),
        allowNull: true,
      },
      bio: {
        type: DataTypes.TEXT,
        allowNull: true,
      },
      avatarUrl: {
        type: DataTypes.TEXT,
        allowNull: true,
        field: 'avatar_url',
      },
      role: {
        type: DataTypes.STRING(20),
        allowNull: false,
        defaultValue: 'USER',
        validate: { isIn: { args: [['ADMIN', 'USER']], msg: 'Peran harus ADMIN atau USER' } },
      },
      isActive: {
        type: DataTypes.BOOLEAN,
        allowNull: false,
        defaultValue: true,
        field: 'is_active',
      },
    },
    {
      sequelize,
      tableName: 'users',
      underscored: true,
      timestamps: true,
      defaultScope: {
        // Kolom sensitif tidak pernah ikut keluar dari query biasa.
        attributes: { exclude: ['passwordHash'] },
      },
      scopes: {
        withPassword: {
          attributes: {
            include: ['passwordHash'],
          },
        },
      },
      indexes: [{ name: 'idx_users_role', fields: ['role'] }],
    },
  );

  return User;
};
