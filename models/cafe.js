'use strict';

const { Model } = require('sequelize');

module.exports = (sequelize, DataTypes) => {
  class Cafe extends Model {
    static associate(models) {
      Cafe.belongsTo(models.User, {
        foreignKey: 'createdBy',
        as: 'creator',
        onDelete: 'SET NULL',
      });
      Cafe.hasMany(models.HangoutPlan, {
        foreignKey: 'cafeId',
        as: 'plans',
        onDelete: 'CASCADE',
      });
      Cafe.hasMany(models.Review, {
        foreignKey: 'cafeId',
        as: 'reviews',
        onDelete: 'CASCADE',
      });
    }
  }

  Cafe.init(
    {
      id: {
        type: DataTypes.BIGINT,
        primaryKey: true,
        autoIncrement: true,
      },
      name: {
        type: DataTypes.STRING(150),
        allowNull: false,
        validate: { len: { args: [3, 150], msg: 'Nama kafe harus 3 sampai 150 karakter' } },
      },
      address: {
        type: DataTypes.TEXT,
        allowNull: false,
      },
      district: {
        type: DataTypes.STRING(80),
        allowNull: true,
      },
      latitude: {
        type: DataTypes.DOUBLE,
        allowNull: false,
        validate: { min: -90, max: 90 },
      },
      longitude: {
        type: DataTypes.DOUBLE,
        allowNull: false,
        validate: { min: -180, max: 180 },
      },
      priceRange: {
        type: DataTypes.STRING(20),
        allowNull: false,
        defaultValue: 'MURAH',
        field: 'price_range',
        validate: { isIn: { args: [['MURAH', 'SEDANG', 'MAHAL']], msg: 'Rentang harga tidak dikenal' } },
      },
      openTime: {
        type: DataTypes.TIME,
        allowNull: true,
        field: 'open_time',
      },
      closeTime: {
        type: DataTypes.TIME,
        allowNull: true,
        field: 'close_time',
      },
      facilities: {
        type: DataTypes.TEXT,
        allowNull: true,
      },
      description: {
        type: DataTypes.TEXT,
        allowNull: true,
      },
      photoUrl: {
        type: DataTypes.TEXT,
        allowNull: true,
        field: 'photo_url',
      },
      ratingAvg: {
        type: DataTypes.DECIMAL(3, 2),
        allowNull: false,
        defaultValue: 0,
        field: 'rating_avg',
      },
      ratingCount: {
        type: DataTypes.INTEGER,
        allowNull: false,
        defaultValue: 0,
        field: 'rating_count',
      },
      createdBy: {
        type: DataTypes.BIGINT,
        allowNull: true,
        field: 'created_by',
      },
    },
    {
      sequelize,
      tableName: 'cafes',
      underscored: true,
      timestamps: true,
      indexes: [
        { name: 'idx_cafes_name', fields: ['name'] },
        { name: 'idx_cafes_district', fields: ['district'] },
      ],
    },
  );

  return Cafe;
};
