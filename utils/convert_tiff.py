#!/usr/bin/env python3
"""
GeoTIFF转换工具
将不兼容的TIFF文件转换为标准GeoTIFF或PNG格式
"""

from osgeo import gdal
import sys
import os

def convert_tiff_to_png(input_file, output_file=None):
    """
    将TIFF文件转换为PNG（含世界文件）
    """
    if output_file is None:
        output_file = input_file.rsplit('.', 1)[0] + '.png'
    
    print(f"📂 读取输入文件: {input_file}")
    
    # 打开输入文件
    ds = gdal.Open(input_file)
    if ds is None:
        print(f"❌ 无法打开文件: {input_file}")
        return False
    
    print(f"✅ 文件打开成功")
    print(f"   尺寸: {ds.RasterXSize} x {ds.RasterYSize}")
    print(f"   波段数: {ds.RasterCount}")
    
    # 转换为PNG
    print(f"🔄 转换为PNG格式...")
    driver = gdal.GetDriverByName('PNG')
    out_ds = driver.CreateCopy(output_file, ds, 0)
    
    if out_ds is None:
        print(f"❌ 转换失败")
        return False
    
    # 保存地理参考信息到世界文件
    geotransform = ds.GetGeoTransform()
    projection = ds.GetProjection()
    
    # 写入世界文件 (.pgw)
    world_file = output_file.rsplit('.', 1)[0] + '.pgw'
    with open(world_file, 'w') as f:
        f.write(f"{geotransform[1]}\n")  # pixel size x
        f.write(f"{geotransform[2]}\n")  # rotation x
        f.write(f"{geotransform[4]}\n")  # rotation y
        f.write(f"{geotransform[5]}\n")  # pixel size y
        f.write(f"{geotransform[0]}\n")  # x of upper left corner
        f.write(f"{geotransform[3]}\n")  # y of upper left corner
    
    # 写入投影信息
    prj_file = output_file.rsplit('.', 1)[0] + '.prj'
    with open(prj_file, 'w') as f:
        f.write(projection)
    
    out_ds = None
    ds = None
    
    print(f"✅ 转换完成: {output_file}")
    print(f"📄 世界文件: {world_file}")
    print(f"📄 投影文件: {prj_file}")
    
    return True

def convert_tiff_to_geotiff(input_file, output_file=None):
    """
    将TIFF文件转换为标准GeoTIFF
    """
    if output_file is None:
        output_file = input_file.rsplit('.', 1)[0] + '_converted.tif'
    
    print(f"📂 读取输入文件: {input_file}")
    
    # 打开输入文件
    ds = gdal.Open(input_file)
    if ds is None:
        print(f"❌ 无法打开文件: {input_file}")
        return False
    
    print(f"✅ 文件打开成功")
    
    # 转换为标准GeoTIFF
    print(f"🔄 转换为标准GeoTIFF...")
    options = gdal.TranslateOptions(
        format='GTiff',
        creationOptions=['TILED=YES', 'COMPRESS=LZW', 'BIGTIFF=IF_SAFER']
    )
    
    out_ds = gdal.Translate(output_file, ds, options=options)
    
    if out_ds is None:
        print(f"❌ 转换失败")
        return False
    
    out_ds = None
    ds = None
    
    print(f"✅ 转换完成: {output_file}")
    return True

if __name__ == '__main__':
    if len(sys.argv) < 2:
        print("使用方法:")
        print("  python convert_tiff.py input.tif")
        print("  python convert_tiff.py input.tif output.png  # 转换为PNG")
        print("  python convert_tiff.py input.tif output.tif  # 转换为标准GeoTIFF")
        sys.exit(1)
    
    input_file = sys.argv[1]
    
    if not os.path.exists(input_file):
        print(f"❌ 文件不存在: {input_file}")
        sys.exit(1)
    
    output_file = sys.argv[2] if len(sys.argv) > 2 else None
    
    # 根据输出文件扩展名选择转换方式
    if output_file and output_file.lower().endswith('.png'):
        success = convert_tiff_to_png(input_file, output_file)
    else:
        success = convert_tiff_to_geotiff(input_file, output_file)
    
    if success:
        print("\n🎉 转换成功！")
    else:
        print("\n❌ 转换失败！")
        sys.exit(1)

